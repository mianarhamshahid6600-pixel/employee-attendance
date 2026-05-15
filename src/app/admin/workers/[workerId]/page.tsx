'use client';

import { useParams } from 'next/navigation';
import { useDoc, useFirestore, useCollection } from '@/firebase';
import { doc, query, collection, where, orderBy } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Calendar, User, Wallet, Clock, AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format, parse, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';
import { Badge } from '@/components/ui/badge';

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

  const payrollSummary = useMemo(() => {
    if (!worker || !logs) return null;

    const now = new Date();
    const start = startOfMonth(now);
    const end = endOfMonth(now);

    const monthlyLogs = logs.filter(log => {
      const logDate = parse(log.date, 'yyyy-MM-dd', new Date());
      return isWithinInterval(logDate, { start, end });
    });

    const daysWorked = monthlyLogs.length;
    
    // Financial Logic:
    // PKR Calculations based on PKR currency
    const standardWorkingDays = 22;
    const dailyRate = (worker.salary || 0) / standardWorkingDays;
    const baseEarned = dailyRate * daysWorked;
    
    // Penalties adjusted for PKR
    const latePenaltyCount = monthlyLogs.filter(log => log.status === 'late').length;
    const veryLatePenaltyCount = monthlyLogs.filter(log => log.status === 'very-late').length;
    const totalDeductions = (latePenaltyCount * 500) + (veryLatePenaltyCount * 1000);
    
    const netSalary = Math.max(0, baseEarned - totalDeductions);

    return {
      daysWorked,
      lates: latePenaltyCount + veryLatePenaltyCount,
      baseEarned,
      totalDeductions,
      netSalary,
      currentMonth: format(now, 'MMMM yyyy')
    };
  }, [worker, logs]);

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
      case 'overtime': return 'bg-blue-500/10 text-blue-500';
      default: return 'bg-blue-500/10 text-blue-500';
    }
  };

  if (!worker) return <div className="p-20 text-center">Loading employee file...</div>;

  return (
    <div className="p-8 space-y-8">
      <header className="flex items-center gap-4">
        <Link href="/admin/workers">
          <Button variant="ghost" size="icon"><ArrowLeft className="w-5 h-5" /></Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold font-headline uppercase italic tracking-tighter">{worker.name}</h1>
          <p className="text-muted-foreground text-sm">{worker.email}</p>
        </div>
      </header>

      {/* Payroll Summary Section */}
      <section className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="glass-card border-primary/20 bg-primary/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase text-muted-foreground flex items-center gap-2">
              <Wallet className="w-3 h-3" /> Monthly Earnings
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black font-headline text-primary">
              PKR {payrollSummary?.netSalary.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </div>
            <p className="text-[10px] text-muted-foreground mt-1">Net payout for {payrollSummary?.currentMonth}</p>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase text-muted-foreground flex items-center gap-2">
              <Calendar className="w-3 h-3" /> Attendance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black font-headline">
              {payrollSummary?.daysWorked} Days
            </div>
            <p className="text-[10px] text-muted-foreground mt-1">Total shifts this month</p>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase text-muted-foreground flex items-center gap-2">
              <AlertTriangle className="w-3 h-3 text-orange-500" /> Late Incidents
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black font-headline text-orange-500">
              {payrollSummary?.lates}
            </div>
            <p className="text-[10px] text-muted-foreground mt-1">Impacted salary calculation</p>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase text-muted-foreground flex items-center gap-2">
              <Clock className="w-3 h-3" /> Penalties
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black font-headline text-destructive">
              -PKR {payrollSummary?.totalDeductions.toLocaleString()}
            </div>
            <p className="text-[10px] text-muted-foreground mt-1">Total deductions applied</p>
          </CardContent>
        </Card>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Profile Info */}
        <div className="space-y-8">
          <Card className="glass-card h-fit">
            <CardHeader>
              <CardTitle className="text-lg font-headline flex items-center gap-2">
                <User className="w-5 h-5 text-primary" /> Profile Overview
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between p-3 rounded-lg bg-secondary/30 border border-white/5">
                <span className="text-muted-foreground text-sm font-medium">Monthly Basic</span>
                <span className="font-bold text-green-500">PKR {worker.salary.toLocaleString()}</span>
              </div>
              <div className="flex justify-between p-3 rounded-lg bg-secondary/30 border border-white/5">
                <span className="text-muted-foreground text-sm font-medium">Shift Start</span>
                <span className="font-bold">{formatToAMPM(worker.targetClockIn)}</span>
              </div>
              <div className="flex justify-between p-3 rounded-lg bg-secondary/30 border border-white/5">
                <span className="text-muted-foreground text-sm font-medium">Shift End</span>
                <span className="font-bold">{formatToAMPM(worker.targetClockOut)}</span>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card bg-accent/5 border-accent/20">
            <CardHeader>
              <CardTitle className="text-sm font-headline">Payroll Rules (PKR)</CardTitle>
            </CardHeader>
            <CardContent className="text-[11px] text-muted-foreground space-y-2">
              <p>• Daily Rate: (Monthly Salary / 22)</p>
              <p>• Late Penalty: PKR 500 deduction</p>
              <p>• Very Late Penalty: PKR 1,000 deduction</p>
              <p className="pt-2 italic border-t border-white/5 mt-2">Calculated based on active logs.</p>
            </CardContent>
          </Card>
        </div>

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
                <TableRow className="border-white/5 bg-secondary/20">
                  <TableHead>Date</TableHead>
                  <TableHead>Clock In</TableHead>
                  <TableHead>Clock Out</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Worked</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs?.map(log => (
                  <TableRow key={log.id} className="border-white/5 hover:bg-white/[0.02]">
                    <TableCell className="text-muted-foreground font-medium">{log.date}</TableCell>
                    <TableCell className="font-mono text-xs">{formatToAMPM(log.clockIn)}</TableCell>
                    <TableCell className="font-mono text-xs">{formatToAMPM(log.clockOut)}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`text-[9px] uppercase font-black border-none px-2 py-0.5 ${getStatusStyle(log.status)}`}>
                        {log.status.replace('-', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono text-accent text-xs">
                      {log.workedMinutes ? `${Math.floor(log.workedMinutes / 60)}h ${log.workedMinutes % 60}m` : '--'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {(!logs || logs.length === 0) && (
              <div className="py-20 text-center text-muted-foreground italic">No history found for this employee.</div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
