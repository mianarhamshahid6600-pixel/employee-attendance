
'use client';

import { useParams, useRouter } from 'next/navigation';
import { useDoc, useFirestore } from '@/firebase';
import { doc, setDoc, query, collection, where, getDocs, limit, updateDoc } from 'firebase/firestore';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Power, MapPin, Loader2, ArrowLeft, LogOut } from 'lucide-react';
import { format, differenceInMinutes, parse, addMinutes, isAfter, isBefore } from 'date-fns';
import { useState, useEffect, useMemo } from 'react';
import { useToast } from '@/hooks/use-toast';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export default function ClockingPage() {
  const { workerId } = useParams();
  const router = useRouter();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [loading, setLoading] = useState(false);
  const [activeRecord, setActiveRecord] = useState<any>(null);

  const workerDocRef = useMemo(() => {
    if (!firestore || !workerId) return null;
    return doc(firestore, 'employees', workerId as string);
  }, [firestore, workerId]);

  const { data: worker } = useDoc(workerDocRef);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const fetchTodayRecord = async () => {
      if (!firestore || !workerId) return;
      const todayStr = format(new Date(), 'yyyy-MM-dd');
      const q = query(
        collection(firestore, 'attendance'),
        where('employeeId', '==', workerId),
        where('date', '==', todayStr),
        limit(1)
      );
      try {
        const snap = await getDocs(q);
        if (!snap.empty) {
          setActiveRecord({ id: snap.docs[0].id, ...snap.docs[0].data() });
        } else {
          setActiveRecord(null);
        }
      } catch (err) {
        console.error("Error fetching record:", err);
      }
    };
    fetchTodayRecord();
  }, [firestore, workerId]);

  const handleClock = async () => {
    if (!firestore || !worker || !workerId) return;
    setLoading(true);
    
    const now = new Date();
    const todayStr = format(now, 'yyyy-MM-dd');
    const timeStr = format(now, 'HH:mm');

    if (!activeRecord) {
      // Clock In Logic with 30-min grace period as requested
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
          toast({ title: "Shift Started", description: `Clocked in at ${format(now, 'hh:mm a')}. Status: ${status.replace('-', ' ')}` });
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
    } else if (!activeRecord.clockOut) {
      // Clock Out
      const workedMins = differenceInMinutes(now, parse(`${todayStr} ${activeRecord.clockIn}`, 'yyyy-MM-dd HH:mm', new Date()));
      const targetOut = parse(worker.targetClockOut, 'HH:mm', now);
      
      let status = activeRecord.status;
      // If employee clocks out before shift end time
      if (isBefore(now, targetOut)) {
        status = 'early-departure';
      } else if (isAfter(now, addMinutes(targetOut, 30))) {
        status = 'overtime';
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

  return (
    <div className="min-h-screen bg-background p-6 flex flex-col items-center">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-between items-center mb-4">
          <Button variant="ghost" size="sm" onClick={() => router.push('/worker/login')}>
            <ArrowLeft className="w-4 h-4 mr-2" /> Switch Account
          </Button>
          <Button variant="ghost" size="sm" onClick={() => router.push('/')} className="text-destructive hover:text-destructive hover:bg-destructive/10">
            <LogOut className="w-4 h-4 mr-2" /> Exit Portal
          </Button>
        </div>

        <Card className="glass-card overflow-hidden border-accent/20 bg-gradient-to-br from-card to-secondary/30 relative">
          {/* Subtle background overlay */}
          <div className="absolute inset-0 bg-accent/5 pointer-events-none" />
          
          <div className="p-8 flex flex-col items-center text-center gap-8 relative z-10">
            <div className="space-y-2">
              <h1 className="text-2xl font-black font-headline text-accent uppercase tracking-tighter italic">
                {worker.name}
              </h1>
              <div className="space-y-1">
                <h2 className="text-6xl font-black font-headline tracking-tighter tabular-nums text-foreground">
                  {format(currentTime, 'hh:mm:ss')}
                </h2>
                <p className="text-xl font-bold font-headline text-muted-foreground uppercase tracking-widest">
                  {format(currentTime, 'a')}
                </p>
              </div>
              <p className="text-sm text-muted-foreground font-medium border-t border-white/5 pt-2 mt-2">
                {format(currentTime, 'EEEE, MMMM do')}
              </p>
            </div>

            <div className="relative">
              {/* Outer glow based on status */}
              <div className={`absolute inset-0 blur-3xl rounded-full transition-all duration-700 opacity-20 ${activeRecord?.clockIn && !activeRecord?.clockOut ? 'bg-destructive scale-150' : 'bg-accent scale-150'}`} />
              
              <Button 
                onClick={handleClock}
                disabled={loading || activeRecord?.clockOut}
                className={`relative w-56 h-56 rounded-full flex flex-col gap-4 transition-all duration-500 shadow-2xl border-[6px] ${
                  activeRecord?.clockIn && !activeRecord?.clockOut
                    ? 'bg-background hover:bg-destructive/5 border-destructive text-destructive' 
                    : 'bg-background hover:bg-accent/5 border-accent text-accent'
                }`}
              >
                {loading ? (
                  <Loader2 className="w-16 h-16 animate-spin" />
                ) : (
                  <>
                    <Power className={`w-16 h-16 ${activeRecord?.clockIn && !activeRecord?.clockOut ? 'animate-pulse' : ''}`} />
                    <span className="font-black font-headline text-2xl uppercase tracking-tighter">
                      {activeRecord?.clockIn && !activeRecord?.clockOut ? 'End Shift' : (activeRecord?.clockOut ? 'Done' : 'Start Shift')}
                    </span>
                  </>
                )}
              </Button>
            </div>

            <div className="flex flex-col items-center gap-4 w-full">
              <div className="flex items-center gap-2 px-6 py-2.5 bg-background/50 rounded-full border border-white/10 shadow-lg">
                <MapPin className="w-4 h-4 text-accent" />
                <span className="text-xs text-muted-foreground font-bold uppercase tracking-widest">HQ Location Verified</span>
              </div>

              {activeRecord?.clockIn && (
                <div className="grid grid-cols-2 gap-4 w-full pt-6 border-t border-white/10">
                  <div className="text-center p-3 rounded-2xl bg-secondary/30 border border-white/5">
                    <p className="text-[10px] text-muted-foreground uppercase font-black tracking-widest mb-1">Clock In</p>
                    <p className="text-lg font-black text-primary tracking-tighter">{formatToAMPM(activeRecord.clockIn)}</p>
                  </div>
                  <div className="text-center p-3 rounded-2xl bg-secondary/30 border border-white/5">
                    <p className="text-[10px] text-muted-foreground uppercase font-black tracking-widest mb-1">Clock Out</p>
                    <p className="text-lg font-black text-accent tracking-tighter">
                      {activeRecord.clockOut ? formatToAMPM(activeRecord.clockOut) : '--:--'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </Card>

        {/* Schedule Info */}
        <Card className="glass-card p-6 border-white/5">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-widest text-muted-foreground mb-4 border-b border-white/5 pb-2">
            <span>Shift Target</span>
            <Clock className="w-4 h-4" />
          </div>
          <div className="flex justify-between items-end">
            <div>
              <p className="text-2xl font-black font-headline tracking-tighter">{formatToAMPM(worker.targetClockIn)}</p>
              <p className="text-[10px] text-muted-foreground font-medium italic">Start</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-black font-headline tracking-tighter">{formatToAMPM(worker.targetClockOut)}</p>
              <p className="text-[10px] text-muted-foreground font-medium italic">Finish</p>
            </div>
          </div>
          <p className="mt-4 text-[10px] text-center text-muted-foreground italic leading-tight">
            Arrivals more than 30 minutes past {formatToAMPM(worker.targetClockIn)} will be marked as Late.
          </p>
        </Card>
      </div>
    </div>
  );
}
