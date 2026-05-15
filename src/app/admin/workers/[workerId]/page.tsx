'use client';

import { useParams } from 'next/navigation';
import { useDoc, useFirestore, useCollection } from '@/firebase';
import { doc, query, collection, where } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Calendar, Wallet, Clock, AlertTriangle, Loader2, Timer, TrendingUp, History } from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format, parse, startOfMonth, endOfMonth, isWithinInterval, differenceInMinutes, isAfter, isBefore, addDays } from 'date-fns';
import { Badge } from '@/components/ui/badge';

export default function WorkerDetails() {
  const { workerId } = useParams();
  const firestore = useFirestore();

  const workerDocRef = useMemo(() => firestore ? doc(firestore, 'employees', workerId as string) : null, [firestore, workerId]);
  const { data: worker, loading: workerLoading } = useDoc(workerDocRef);

  const attendanceQuery = useMemo(() => {
    if (!firestore || !workerId) return null;
    return query(
      collection(firestore, 'attendance'),
      where('employeeId', '==', workerId)
    );
  }, [firestore, workerId]);

  const { data: logs, loading: logsLoading } = useCollection(attendanceQuery);

  const sortedLogs = useMemo(() => {
    if (!logs) return [];
    return [...logs].sort((a, b) => b.date.localeCompare(a.date));
  }, [logs]);

  const formatDuration = (mins: number) => {
    if (mins === undefined || mins === null || mins <= 0) return '-';
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  const formatToAMPM = (timeStr: string) => {
    if (!timeStr) return '--:--';
    try {
      return format(parse(timeStr, 'HH:mm', new Date()), 'hh:mm a');
    } catch (e) {
      return timeStr;
    }
  };

  const calculateShiftMetrics = (log: any, employee: any) => {
    if (!employee || !log.clockIn) return { lateMins: 0, earlyGoMins: 0, overtimeMins: 0, exactMins: 0 };

    try {
      const baseDate = parse(log.date, 'yyyy-MM-dd', new Date());
      const clockInTime = parse(log.clockIn, 'HH:mm', baseDate);
      const targetInTime = parse(employee.targetClockIn, 'HH:mm', baseDate);
      
      let targetOutTime = parse(employee.targetClockOut, 'HH:mm', baseDate);
      // Handle cross-midnight target shift
      if (isBefore(targetOutTime, targetInTime)) {
        targetOutTime = addDays(targetOutTime, 1);
      }

      let lateMins = 0;
      if (isAfter(clockInTime, targetInTime)) {
        lateMins = differenceInMinutes(clockInTime, targetInTime);
      }

      let earlyGoMins = 0;
      let overtimeMins = 0;
      let exactMins = 0;

      if (log.clockOut) {
        let clockOutTime = parse(log.clockOut, 'HH:mm', baseDate);
        // Handle cross-midnight actual shift
        if (isBefore(clockOutTime, clockInTime)) {
          clockOutTime = addDays(clockOutTime, 1);
        }

        exactMins = differenceInMinutes(clockOutTime, clockInTime);

        if (isBefore(clockOutTime, targetOutTime)) {
          earlyGoMins = differenceInMinutes(targetOutTime, clockOutTime);
        } else if (isAfter(clockOutTime, targetOutTime)) {
          overtimeMins = differenceInMinutes(clockOutTime, targetOutTime);
        }
      }

      return { lateMins, earlyGoMins, overtimeMins, exactMins };
    } catch (e) {
      return { lateMins: 0, earlyGoMins: 0, overtimeMins: 0, exactMins: 0 };
    }
  };

  const payrollSummary = useMemo(() => {
    const defaults = {
      daysWorked: 0,
      totalLateMins: 0,
      totalEarlyMins: 0,
      totalOvertimeMins: 0,
      totalExactMins: 0,
      baseEarned: 0,
      totalDeductions: 0,
      netSalary: 0,
      currentMonth: format(new Date(), 'MMMM yyyy')
    };

    if (!worker || !logs) return defaults;

    const now = new Date();
    const start = startOfMonth(now);
    const end = endOfMonth(now);

    const monthlyLogs = logs.filter(log => {
      try {
        const logDate = parse(log.date, 'yyyy-MM-dd', new Date());
        return isWithinInterval(logDate, { start, end });
      } catch (e) {
        return false;
      }
    });

    let totalLateMins = 0;
    let totalEarlyMins = 0;
    let totalOvertimeMins = 0;
    let totalExactMins = 0;
    let latePenaltyCount = 0;
    let veryLatePenaltyCount = 0;

    monthlyLogs.forEach(log => {
      const metrics = calculateShiftMetrics(log, worker);
      totalLateMins += metrics.lateMins;
      totalEarlyMins += metrics.earlyGoMins;
      totalOvertimeMins += metrics.overtimeMins;
      totalExactMins += metrics.exactMins;

      if (log.status === 'late') latePenaltyCount++;
      if (log.status === 'very-late') veryLatePenaltyCount++;
    });

    const daysWorked = monthlyLogs.length;
    const workingDaysInMonth = 30;
    const dailyRate = (Number(worker.salary) || 0) / workingDaysInMonth;
    const baseEarned = dailyRate * daysWorked;
    
    const totalDeductions = (latePenaltyCount * 500) + (veryLatePenaltyCount * 1000);
    const netSalary = Math.max(0, baseEarned - totalDeductions);

    return {
      daysWorked,
      totalLateMins,
      totalEarlyMins,
      totalOvertimeMins,
      totalExactMins,
      baseEarned,
      totalDeductions,
      netSalary,
      currentMonth: format(now, 'MMMM yyyy')
    };
  }, [worker, logs]);

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'on-time': return 'bg-green-500/10 text-green-500';
      case 'late': return 'bg-orange-500/10 text-orange-500';
      case 'very-late': return 'bg-red-500/10 text-red-500';
      case 'early-departure': return 'bg-yellow-500/10 text-yellow-500';
      default: return 'bg-blue-500/10 text-blue-500';
    }
  };

  if (workerLoading) return (
    <div className="p-20 flex flex-col items-center gap-4 text-muted-foreground">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
      <p className="italic font-medium">Opening employee file...</p>
    </div>
  );

  if (!worker) return (
    <div className="p-20 text-center space-y-4">
      <p className="text-muted-foreground italic">Employee record not found.</p>
      <Link href="/admin/workers">
        <Button variant="outline">Back to Directory</Button>
      </Link>
    </div>
  );

  return (
    <div className="p-8 space-y-8">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="flex items-center gap-4">
          <Link href="/admin/workers">
            <Button variant="ghost" size="icon" className="rounded-full hover:bg-secondary"><ArrowLeft className="w-5 h-5" /></Button>
          </Link>
          <div>
            <h1 className="text-4xl font-black font-headline uppercase italic tracking-tighter">{worker.name}</h1>
            <div className="flex items-center gap-2 text-muted-foreground text-sm font-medium mt-1">
              <Clock className="w-4 h-4 text-primary" />
              <span>Shift Hours: {formatToAMPM(worker.targetClockIn)} - {formatToAMPM(worker.targetClockOut)}</span>
            </div>
            <p className="text-muted-foreground text-[10px] mt-1 opacity-60">{worker.email} • ID: {workerId}</p>
          </div>
        </div>
        <div className="bg-primary/10 border border-primary/20 p-4 rounded-2xl flex flex-col items-end shadow-xl shadow-primary/5">
          <p className="text-[10px] uppercase font-black text-primary/70 tracking-widest mb-1">Estimated Net Payout</p>
          <div className="text-3xl font-black font-headline text-primary tracking-tighter">
            PKR {payrollSummary.netSalary.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </div>
          <p className="text-[9px] text-muted-foreground font-bold italic mt-1">Current Month Summary</p>
        </div>
      </header>

      {/* Monthly Performance Summary */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="glass-card border-white/5 bg-secondary/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-[10px] uppercase text-muted-foreground font-black tracking-widest flex items-center gap-2">
              <Timer className="w-3 h-3 text-orange-500" /> Total Late Hours
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black font-headline text-orange-500">
              {formatDuration(payrollSummary.totalLateMins)}
            </div>
            <p className="text-[10px] text-muted-foreground mt-1 font-medium italic">Across {payrollSummary.daysWorked} days</p>
          </CardContent>
        </Card>

        <Card className="glass-card border-white/5 bg-secondary/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-[10px] uppercase text-muted-foreground font-black tracking-widest flex items-center gap-2">
              <History className="w-3 h-3 text-yellow-500" /> Total Early Go
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black font-headline text-yellow-500">
              {formatDuration(payrollSummary.totalEarlyMins)}
            </div>
            <p className="text-[10px] text-muted-foreground mt-1 font-medium italic">Early departures total</p>
          </CardContent>
        </Card>

        <Card className="glass-card border-white/5 bg-secondary/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-[10px] uppercase text-muted-foreground font-black tracking-widest flex items-center gap-2">
              <TrendingUp className="w-3 h-3 text-green-500" /> Total Overtime
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black font-headline text-green-500">
              {formatDuration(payrollSummary.totalOvertimeMins)}
            </div>
            <p className="text-[10px] text-muted-foreground mt-1 font-medium italic">Extra time recorded</p>
          </CardContent>
        </Card>

        <Card className="glass-card border-white/5 bg-primary/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-[10px] uppercase text-muted-foreground font-black tracking-widest flex items-center gap-2">
              <Clock className="w-3 h-3 text-primary" /> Net Working Hours
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black font-headline text-primary">
              {formatDuration(payrollSummary.totalExactMins)}
            </div>
            <p className="text-[10px] text-muted-foreground mt-1 font-medium italic">Actual work duration</p>
          </CardContent>
        </Card>
      </section>

      {/* History Table */}
      <Card className="glass-card border-white/5 overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between bg-secondary/10 border-b border-white/5">
          <CardTitle className="text-lg font-headline flex items-center gap-2 italic uppercase tracking-tighter">
            <History className="w-5 h-5 text-accent" /> Shift Intelligence Matrix
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-white/5 bg-secondary/20">
                <TableHead className="text-[10px] uppercase font-black">Date</TableHead>
                <TableHead className="text-[10px] uppercase font-black">Timeline (IN/OUT)</TableHead>
                <TableHead className="text-[10px] uppercase font-black">Status</TableHead>
                <TableHead className="text-[10px] uppercase font-black text-orange-500">Late Duration</TableHead>
                <TableHead className="text-[10px] uppercase font-black text-yellow-500">Early Go</TableHead>
                <TableHead className="text-[10px] uppercase font-black text-green-500">Overtime</TableHead>
                <TableHead className="text-[10px] uppercase font-black text-right text-primary">Exact Work</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logsLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" />
                  </TableCell>
                </TableRow>
              ) : sortedLogs.map(log => {
                const metrics = calculateShiftMetrics(log, worker);
                return (
                  <TableRow key={log.id} className="border-white/5 hover:bg-white/[0.03] transition-colors">
                    <TableCell className="text-muted-foreground font-bold text-xs">{log.date}</TableCell>
                    <TableCell className="font-mono text-[10px]">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-foreground">IN: {formatToAMPM(log.clockIn)}</span>
                        <span className="text-muted-foreground/50">OUT: {log.clockOut ? formatToAMPM(log.clockOut) : '--:--'}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`text-[9px] uppercase font-black border-none px-2 py-0.5 rounded-md ${getStatusStyle(log.status)}`}>
                        {log.status.replace('-', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-[11px] text-orange-500/70 font-bold">
                      {metrics.lateMins > 0 ? formatDuration(metrics.lateMins) : '-'}
                    </TableCell>
                    <TableCell className="font-mono text-[11px] text-yellow-500/70 font-bold">
                      {metrics.earlyGoMins > 0 ? formatDuration(metrics.earlyGoMins) : '-'}
                    </TableCell>
                    <TableCell className="font-mono text-[11px] text-green-500/70 font-bold">
                      {metrics.overtimeMins > 0 ? formatDuration(metrics.overtimeMins) : '-'}
                    </TableCell>
                    <TableCell className="text-right font-mono text-primary text-[11px] font-black">
                      {formatDuration(metrics.exactMins)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          {!logsLoading && sortedLogs.length === 0 && (
            <div className="py-20 text-center text-muted-foreground italic font-medium">
              No shift history recorded for this employee.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
