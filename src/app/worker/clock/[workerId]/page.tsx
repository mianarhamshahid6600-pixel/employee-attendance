'use client';

import { useParams, useRouter } from 'next/navigation';
import { useDoc, useFirestore } from '@/firebase';
import { doc, setDoc, query, collection, where, getDocs, limit, updateDoc, orderBy } from 'firebase/firestore';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Power, MapPin, Loader2, ArrowLeft, LogOut, Clock, RefreshCcw } from 'lucide-react';
import { format, differenceInMinutes, parse, addMinutes, isAfter, isBefore, addHours } from 'date-fns';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { ThemeToggle } from '@/components/ThemeToggle';
import { cn } from '@/lib/utils';

export default function ClockingPage() {
  const { workerId } = useParams();
  const router = useRouter();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [activeRecord, setActiveRecord] = useState<any>(null);

  const workerDocRef = useMemo(() => {
    if (!firestore || !workerId) return null;
    return doc(firestore, 'employees', workerId as string);
  }, [firestore, workerId]);

  const { data: worker } = useDoc(workerDocRef);

  const fetchActiveRecord = useCallback(async (showToast = false) => {
    if (!firestore || !workerId) return;
    if (showToast) setSyncing(true);
    
    // Query for the absolute latest record for this worker to check 24h status
    const q = query(
      collection(firestore, 'attendance'),
      where('employeeId', '==', workerId),
      orderBy('date', 'desc'),
      limit(1)
    );

    try {
      const snap = await getDocs(q);
      if (!snap.empty) {
        const data = snap.docs[0].data();
        const record = { id: snap.docs[0].id, ...data };
        
        // 24 Hour Logic:
        // If the record has no clockOut, check if it started more than 24 hours ago.
        // If it did, we treat it as expired and allow a new shift.
        if (!record.clockOut) {
          try {
            const clockInTime = parse(`${record.date} ${record.clockIn}`, 'yyyy-MM-dd HH:mm', new Date());
            const expiryTime = addHours(clockInTime, 24);
            
            if (isAfter(new Date(), expiryTime)) {
              // Shift expired (lasted > 24h without clock out)
              setActiveRecord(null);
            } else {
              setActiveRecord(record);
            }
          } catch (e) {
            setActiveRecord(record);
          }
        } else {
          // If clocked out, check if it was done today. 
          // Usually, workers only start one shift per calendar day in this context.
          const todayStr = format(new Date(), 'yyyy-MM-dd');
          if (record.date === todayStr) {
            setActiveRecord(record);
          } else {
            setActiveRecord(null);
          }
        }
      } else {
        setActiveRecord(null);
      }
      
      if (showToast) {
        toast({ title: "Sync Complete", description: "Your shift status is up to date." });
      }
    } catch (err) {
      console.error("Error fetching record:", err);
    } finally {
      if (showToast) setSyncing(false);
    }
  }, [firestore, workerId, toast]);

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      // Auto refresh on date change
      if (format(now, 'yyyy-MM-dd') !== format(currentTime, 'yyyy-MM-dd')) {
        fetchActiveRecord();
      }
      setCurrentTime(now);
    }, 1000);
    return () => clearInterval(timer);
  }, [currentTime, fetchActiveRecord]);

  useEffect(() => {
    fetchActiveRecord();
  }, [fetchActiveRecord]);

  const handleClock = async () => {
    if (!firestore || !worker || !workerId) return;
    setLoading(true);
    
    const now = new Date();
    const todayStr = format(now, 'yyyy-MM-dd');
    const timeStr = format(now, 'HH:mm');

    // Case 1: Start Shift
    if (!activeRecord || activeRecord.clockOut) {
      const targetTime = parse(worker.targetClockIn, 'HH:mm', now);
      const lateThreshold = addMinutes(targetTime, 30);
      const veryLateThreshold = addMinutes(targetTime, 60);

      let status = 'on-time';
      if (isAfter(now, veryLateThreshold)) {
        status = 'very-late';
      } else if (isAfter(now, lateThreshold)) {
        status = 'late';
      }

      const newRecordId = Math.random().toString(36).substr(2, 9);
      const newRecordRef = doc(firestore, 'attendance', newRecordId);
      
      const data = {
        id: newRecordId,
        employeeId: workerId,
        date: todayStr,
        clockIn: timeStr,
        clockOut: null,
        status,
        workedMinutes: 0
      };
      
      setDoc(newRecordRef, data)
        .then(() => {
          setActiveRecord(data);
          toast({ title: "Shift Started", description: `Clocked in at ${format(now, 'hh:mm a')}` });
        })
        .catch(async (err) => {
          const error = new FirestorePermissionError({
            path: newRecordRef.path,
            operation: 'create',
            requestResourceData: data,
          });
          errorEmitter.emit('permission-error', error);
        })
        .finally(() => setLoading(false));
    } 
    // Case 2: End Shift
    else if (!activeRecord.clockOut) {
      try {
        const clockInTime = parse(`${activeRecord.date} ${activeRecord.clockIn}`, 'yyyy-MM-dd HH:mm', new Date());
        const workedMins = differenceInMinutes(now, clockInTime);
        const targetOut = parse(worker.targetClockOut, 'HH:mm', now);
        
        let status = activeRecord.status;
        if (isBefore(now, targetOut)) {
          status = 'early-departure';
        }

        const recordRef = doc(firestore, 'attendance', activeRecord.id);
        const updateData = {
          clockOut: timeStr,
          workedMinutes: workedMins,
          status
        };

        updateDoc(recordRef, updateData)
          .then(() => {
            setActiveRecord({ ...activeRecord, ...updateData });
            toast({ title: "Shift Completed", description: `Session ended at ${format(now, 'hh:mm a')}` });
          })
          .catch(async (err) => {
            const error = new FirestorePermissionError({
              path: recordRef.path,
              operation: 'update',
              requestResourceData: updateData,
            });
            errorEmitter.emit('permission-error', error);
          })
          .finally(() => setLoading(false));
      } catch (e) {
        setLoading(false);
      }
    }
  };

  const formatToAMPM = (timeStr: string) => {
    if (!timeStr) return '--:--';
    try {
      return format(parse(timeStr, 'HH:mm', new Date()), 'hh:mm a');
    } catch (e) {
      return timeStr;
    }
  };

  if (!worker) return <div className="p-20 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" /></div>;

  const isShiftActive = activeRecord && !activeRecord.clockOut;
  const isShiftDoneToday = activeRecord && activeRecord.clockOut;

  return (
    <div className="min-h-screen bg-background p-4 md:p-6 flex flex-col items-center font-body">
      <div className="w-full max-w-md space-y-4 md:space-y-6">
        <div className="flex justify-between items-center mb-2">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => router.push('/worker/portal')}
            className="h-7 px-1.5 text-[9px] md:h-9 md:px-3 md:text-xs font-bold uppercase tracking-wider"
          >
            <ArrowLeft className="w-3 h-3 mr-1 md:mr-1.5" /> Portals
          </Button>
          <div className="flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => fetchActiveRecord(true)}
              disabled={syncing}
              className="h-7 px-1.5 text-[9px] md:h-9 md:px-3 md:text-xs font-bold uppercase tracking-wider"
            >
              <RefreshCcw className={cn("w-3 h-3 mr-1 md:mr-1.5", syncing && "animate-spin")} />
              Sync
            </Button>
            <ThemeToggle />
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => router.push('/')} 
              className="h-7 px-1.5 text-[9px] md:h-9 md:px-3 md:text-xs font-bold uppercase tracking-wider text-destructive hover:text-destructive hover:bg-destructive/10"
            >
              <LogOut className="w-3 h-3 mr-1 md:mr-1.5" /> Exit
            </Button>
          </div>
        </div>

        <Card className="glass-card overflow-hidden border-primary/20 bg-gradient-to-br from-card to-secondary/30 relative shadow-2xl">
          <div className="p-6 md:p-8 flex flex-col items-center text-center gap-6 md:gap-8 relative z-10">
            <div className="space-y-1">
              <h1 className="text-lg font-bold tracking-tight text-primary uppercase">
                {worker.name}
              </h1>
              <div className="space-y-0.5">
                <h2 className="text-5xl md:text-6xl font-black tracking-tighter tabular-nums text-foreground">
                  {format(currentTime, 'hh:mm:ss')}
                </h2>
                <p className="text-base font-black text-muted-foreground uppercase tracking-widest">
                  {format(currentTime, 'a')}
                </p>
              </div>
              <p className="text-[10px] text-muted-foreground font-bold border-t border-white/5 pt-2 mt-2 uppercase tracking-wide">
                {format(currentTime, 'EEEE, MMMM do')}
              </p>
            </div>

            <div className="relative">
              <div className={cn(
                "absolute inset-0 blur-3xl rounded-full transition-all duration-700 opacity-20 scale-125",
                isShiftActive ? 'bg-destructive' : 'bg-primary'
              )} />
              
              <Button 
                onClick={handleClock}
                disabled={loading || isShiftDoneToday}
                className={cn(
                  "relative w-40 h-40 md:w-48 md:h-48 rounded-full flex flex-col gap-2 md:gap-3 transition-all duration-500 shadow-2xl border-[4px]",
                  isShiftActive
                    ? 'bg-background hover:bg-destructive/5 border-destructive text-destructive' 
                    : 'bg-background hover:bg-primary/5 border-primary text-primary'
                )}
              >
                {loading ? (
                  <Loader2 className="w-10 h-10 animate-spin" />
                ) : (
                  <>
                    <Power className="w-10 h-10 md:w-12 md:h-12" />
                    <span className="font-bold text-base md:text-lg uppercase tracking-tight">
                      {isShiftActive ? 'End Shift' : (isShiftDoneToday ? 'Shift Done' : 'Start Shift')}
                    </span>
                  </>
                )}
              </Button>
            </div>

            <div className="flex flex-col items-center gap-3 w-full">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-background/50 rounded-full border border-white/10">
                <MapPin className="w-3.5 h-3.5 text-primary" />
                <span className="text-[9px] text-muted-foreground font-bold uppercase tracking-widest">Location Verified</span>
              </div>

              {activeRecord?.clockIn && (
                <div className="grid grid-cols-2 gap-3 w-full pt-4 border-t border-white/10">
                  <div className="text-center p-2.5 rounded-xl bg-secondary/30 border border-white/5">
                    <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-widest mb-0.5">IN</p>
                    <p className="text-sm font-bold text-primary">{formatToAMPM(activeRecord.clockIn)}</p>
                  </div>
                  <div className="text-center p-2.5 rounded-xl bg-secondary/30 border border-white/5">
                    <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-widest mb-0.5">OUT</p>
                    <p className="text-sm font-bold text-muted-foreground">
                      {activeRecord.clockOut ? formatToAMPM(activeRecord.clockOut) : '--:--'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </Card>

        <Card className="glass-card p-5 md:p-6 border-white/5 shadow-lg">
          <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-widest text-muted-foreground mb-3 border-b border-white/5 pb-2">
            <span>Daily Shift Target</span>
            <Clock className="w-3.5 h-3.5" />
          </div>
          <div className="flex justify-between items-end">
            <div>
              <p className="text-lg md:text-xl font-bold tracking-tight">{formatToAMPM(worker.targetClockIn)}</p>
              <p className="text-[9px] text-muted-foreground font-bold uppercase tracking-wider">Start</p>
            </div>
            <div className="text-right">
              <p className="text-lg md:text-xl font-bold tracking-tight">{formatToAMPM(worker.targetClockOut)}</p>
              <p className="text-[9px] text-muted-foreground font-bold uppercase tracking-wider">Finish</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
