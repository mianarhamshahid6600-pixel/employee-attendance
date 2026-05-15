
'use client';

import { useParams, useRouter } from 'next/navigation';
import { useDoc, useFirestore } from '@/firebase';
import { doc, setDoc, query, collection, where, getDocs, limit, updateDoc } from 'firebase/firestore';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Power, MapPin, Loader2, ArrowLeft } from 'lucide-react';
import { format, differenceInMinutes, parse, addMinutes, isAfter } from 'date-fns';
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
      // Clock In Logic with 30-min grace period
      const targetTime = parse(worker.targetClockIn, 'HH:mm', now);
      const graceTime = addMinutes(targetTime, 30);
      const veryLateThreshold = addMinutes(targetTime, 60);

      let status = 'on-time';
      if (isAfter(now, veryLateThreshold)) {
        status = 'very-late';
      } else if (isAfter(now, graceTime)) {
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
          toast({ title: "Clocked In", description: `Recorded at ${format(now, 'hh:mm a')}` });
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
      if (isAfter(targetOut, now)) {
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
          toast({ title: "Clocked Out", description: `Session ended at ${format(now, 'hh:mm a')}` });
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
        <Button variant="ghost" onClick={() => router.back()} className="mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Portal
        </Button>

        <Card className="glass-card overflow-hidden border-accent/20 bg-gradient-to-br from-card to-secondary/30">
          <div className="p-8 flex flex-col items-center text-center gap-6">
            <div className="flex flex-col gap-1">
              <h1 className="text-xl font-bold font-headline text-accent uppercase tracking-tighter">
                {worker.name}
              </h1>
              <h2 className="text-5xl font-bold font-headline tracking-tighter tabular-nums">
                {format(currentTime, 'hh:mm:ss a')}
              </h2>
              <p className="text-sm text-muted-foreground font-medium">
                {format(currentTime, 'EEEE, MMMM do')}
              </p>
            </div>

            <div className="relative group">
              <div className={`absolute inset-0 blur-2xl rounded-full transition-all duration-500 opacity-20 ${activeRecord?.clockIn && !activeRecord?.clockOut ? 'bg-destructive scale-110' : 'bg-accent scale-110'}`} />
              <Button 
                onClick={handleClock}
                disabled={loading || activeRecord?.clockOut}
                className={`relative w-48 h-48 rounded-full flex flex-col gap-3 transition-all duration-300 shadow-2xl border-4 ${
                  activeRecord?.clockIn && !activeRecord?.clockOut
                    ? 'bg-background hover:bg-destructive/10 border-destructive text-destructive' 
                    : 'bg-background hover:bg-accent/10 border-accent text-accent'
                }`}
              >
                {loading ? (
                  <Loader2 className="w-12 h-12 animate-spin" />
                ) : (
                  <>
                    <Power className="w-12 h-12" />
                    <span className="font-headline font-bold text-lg">
                      {activeRecord?.clockIn && !activeRecord?.clockOut ? 'Clock Out' : (activeRecord?.clockOut ? 'Shift Done' : 'Clock In')}
                    </span>
                  </>
                )}
              </Button>
            </div>

            <div className="flex items-center gap-2 px-4 py-2 bg-background/40 rounded-full border border-white/5">
              <MapPin className="w-4 h-4 text-accent" />
              <span className="text-xs text-muted-foreground font-medium">Verified Location</span>
            </div>

            {activeRecord?.clockIn && (
              <div className="flex justify-between w-full pt-4 border-t border-white/5">
                <div className="text-left">
                  <p className="text-[10px] text-muted-foreground uppercase font-bold">Shift Start</p>
                  <p className="text-lg font-bold text-primary">{formatToAMPM(activeRecord.clockIn)}</p>
                </div>
                {activeRecord.clockOut && (
                  <div className="text-right">
                    <p className="text-[10px] text-muted-foreground uppercase font-bold">Shift End</p>
                    <p className="text-lg font-bold text-accent">{formatToAMPM(activeRecord.clockOut)}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
