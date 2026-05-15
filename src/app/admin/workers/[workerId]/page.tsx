
'use client';

import { useParams } from 'next/navigation';
import { useDoc, useFirestore, useCollection } from '@/firebase';
import { doc, query, collection, where, orderBy } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Calendar, User } from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format, parse } from 'date-fns';

export default function WorkerDetails() {
  const { workerId } = useParams();
  const firestore = useFirestore();

  const workerDocRef = useMemo(() => firestore ? doc(firestore, 'employees', workerId as string) : null, [firestore, workerId]);
  const { data: worker } = useDoc(workerDocRef);

  const attendanceQuery = useMemo(() => {
    if (!firestore || !workerId) return null;
    return query(
      collection(firestore, 'attendance'),
      where('employeeId', '==', workerId),
      orderBy('date', 'desc')
    );
  }, [firestore, workerId]);

  const { data: logs } = useCollection(attendanceQuery);

  const formatToAMPM = (timeStr: string) => {
    if (!timeStr) return '--:--';
    try {
      return format(parse(timeStr, 'HH:mm', new Date()), 'hh:mm a');
    } catch (e) {
      return timeStr;
    }
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'on-time': return 'bg-green-500/10 text-green-500';
      case 'late': return 'bg-orange-500/10 text-orange-500';
      case 'very-late': return 'bg-red-500/10 text-red-500';
      case 'early-departure': return 'bg-yellow-500/10 text-yellow-500';
      default: return 'bg-blue-500/10 text-blue-500';
    }
  };

  if (!worker) return <div className="p-20 text-center">Loading employee file...</div>;

  return (
    <div className="min-h-screen bg-background p-8 space-y-8 max-w-7xl mx-auto">
      <header className="flex items-center gap-4">
        <Link href="/admin/workers">
          <Button variant="ghost" size="icon"><ArrowLeft className="w-5 h-5" /></Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold font-headline">{worker.name}</h1>
          <p className="text-muted-foreground">{worker.email}</p>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Profile Info */}
        <Card className="glass-card h-fit">
          <CardHeader>
            <CardTitle className="text-lg font-headline flex items-center gap-2">
              <User className="w-5 h-5 text-primary" /> Profile Overview
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <div className="flex justify-between p-3 rounded-lg bg-secondary/30">
                <span className="text-muted-foreground text-sm">Monthly Salary</span>
                <span className="font-bold text-green-500">${worker.salary.toLocaleString()}</span>
              </div>
              <div className="flex justify-between p-3 rounded-lg bg-secondary/30">
                <span className="text-muted-foreground text-sm">Shift Start</span>
                <span className="font-bold">{formatToAMPM(worker.targetClockIn)}</span>
              </div>
              <div className="flex justify-between p-3 rounded-lg bg-secondary/30">
                <span className="text-muted-foreground text-sm">Shift End</span>
                <span className="font-bold">{formatToAMPM(worker.targetClockOut)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Attendance History */}
        <Card className="lg:col-span-2 glass-card">
          <CardHeader>
            <CardTitle className="text-lg font-headline flex items-center gap-2">
              <Calendar className="w-5 h-5 text-accent" /> Attendance History
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow className="border-white/5">
                  <TableHead>Date</TableHead>
                  <TableHead>Clock In</TableHead>
                  <TableHead>Clock Out</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Duration</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs?.map(log => (
                  <TableRow key={log.id} className="border-white/5">
                    <TableCell className="text-muted-foreground font-medium">{log.date}</TableCell>
                    <TableCell className="font-mono">{formatToAMPM(log.clockIn)}</TableCell>
                    <TableCell className="font-mono">{formatToAMPM(log.clockOut)}</TableCell>
                    <TableCell>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${getStatusStyle(log.status)}`}>
                        {log.status.replace('-', ' ')}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-mono text-accent">
                      {log.workedMinutes ? `${Math.floor(log.workedMinutes / 60)}h ${log.workedMinutes % 60}m` : '--'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {logs?.length === 0 && (
              <div className="py-20 text-center text-muted-foreground italic">No history found for this employee.</div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
