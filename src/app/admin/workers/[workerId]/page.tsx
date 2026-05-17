'use client';

import { useParams } from 'next/navigation';
import { useDoc, useFirestore, useCollection } from '@/firebase';
import { doc, query, collection, where } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Clock, History, Timer, TrendingUp, Loader2, Wallet } from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { format, parse, startOfMonth, endOfMonth, isWithinInterval, differenceInMinutes, isAfter, isBefore, addDays } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { ThemeToggle } from '@/components/ThemeToggle';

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
      
      // Scheduled Window
      let targetIn = parse(employee.targetClockIn, 'HH:mm', baseDate);
      let targetOut = parse(employee.targetClockOut, 'HH:mm', baseDate);
      if (isBefore(targetOut, targetIn)) {
        targetOut = addDays(targetOut, 1);
      }
      const scheduledDuration = differenceInMinutes(targetOut, targetIn);

      // Actual Window
      let actualIn = parse(log.clockIn, 'HH:mm', baseDate);
      let actualOut = log.clockOut ? parse(log.clockOut, 'HH:mm', baseDate) : null;
      
      // Handle actual clock out across midnight
      if (actualOut && isBefore(actualOut, actualIn)) {
        actualOut = addDays(actualOut, 1);
      }

      let lateMins = 0;
      if (isAfter(actualIn, targetIn)) {
        lateMins = differenceInMinutes(actualIn, targetIn);
      }

      let earlyGoMins = 0;
      let overtimeMins = 0;
      let exactMins = 0;

      if (actualOut) {
        exactMins = differenceInMinutes(actualOut, actualIn);

        // Early Departure: Left before the scheduled end time
        if (isBefore(actualOut, targetOut)) {
          earlyGoMins = differenceInMinutes(targetOut, actualOut);
        }

        // Overtime: Total work exceeding scheduled duration
        if (exactMins > scheduledDuration) {
          overtimeMins = exactMins - scheduledDuration;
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

      if (metrics.lateMins > 60) veryLatePenaltyCount++;
      else if (metrics.lateMins > 15) latePenaltyCount++;
    });

    const dailyRate = (Number(worker.salary) || 0) / 30;
    const baseEarned = dailyRate * monthlyLogs.length;
    const totalDeductions = (latePenaltyCount * 500) + (veryLatePenaltyCount * 1000);
    const netSalary = Math.max(0, baseEarned - totalDeductions);

    return {
      daysWorked: monthlyLogs.length,
      totalLateMins,
      totalEarlyMins,
      totalOvertimeMins,
      totalExactMins,
      baseEarned,
      totalDeductions,
      netSalary,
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
      <p className="font-medium">Opening employee file...</p>
    </div>
  );

  if (!worker) return (
    <div className="p-8 text-center space-y-4">
      <p className="text-muted-foreground">Employee record not found.</p>
      <Link href="/admin/workers">
        <Button variant="outline">Back to Directory</Button>
      </Link>
    </div>
  );

  return (
    <div className="p-4 md:p-8 space-y-6 md:space-y-8 font-body">
      <header className="flex flex-col gap-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/admin/workers">
              <Button variant="ghost" size="icon" className="rounded-full shrink-0 h-9 w-9"><ArrowLeft className="w-5 h-5" /></Button>
            </Link>
            <div className="min-w-0">
              <h1 className="text-2xl md:text-3xl font-bold font-headline uppercase tracking-tighter truncate">{worker.name}</h1>
              <div className="flex items-center gap-2 text-muted-foreground text-[10px] font-bold uppercase tracking-wider mt-0.5">
                <Clock className="w-3.5 h-3.5 text-primary" />
                <span>Shift: {formatToAMPM(worker.targetClockIn)} - {formatToAMPM(worker.targetClockOut)}</span>
              </div>
            </div>
          </div>
          <ThemeToggle />
        </div>

        <Card className="bg-primary/5 border-primary/20 p-5 rounded-2xl flex flex-col items-center md:items-end shadow-xl shadow-primary/5">
          <p className="text-[10px] uppercase font-bold text-primary/70 tracking-widest mb-1">Estimated Net Payout (Monthly)</p>
          <div className="text-2xl md:text-3xl font-bold font-headline text-primary tracking-tighter">
            PKR {payrollSummary.netSalary.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </div>
          <p className="text-[9px] text-muted-foreground font-bold mt-1 text-center md:text-right">Calculated for {payrollSummary.daysWorked} active workdays</p>
        </Card>
      </header>

      {/* Summary Stats Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <StatItem title="Late Mins" value={formatDuration(payrollSummary.totalLateMins)} icon={<Timer className="w-3.5 h-3.5 text-orange-500" />} color="text-orange-500" />
        <StatItem title="Early Go" value={formatDuration(payrollSummary.totalEarlyMins)} icon={<History className="w-3.5 h-3.5 text-yellow-500" />} color="text-yellow-500" />
        <StatItem title="Overtime" value={formatDuration(payrollSummary.totalOvertimeMins)} icon={<TrendingUp className="w-3.5 h-3.5 text-green-500" />} color="text-green-500" />
        <StatItem title="Net Hours" value={formatDuration(payrollSummary.totalExactMins)} icon={<Clock className="w-3.5 h-3.5 text-primary" />} color="text-primary" />
      </section>

      {/* History Matrix */}
      <Card className="glass-card border-white/5 overflow-hidden">
        <CardHeader className="p-4 md:p-6 flex flex-row items-center justify-between bg-secondary/10 border-b border-white/5">
          <CardTitle className="text-sm md:text-base font-headline flex items-center gap-2 uppercase tracking-tighter font-bold">
            <History className="w-5 h-5 text-accent" /> Attendance Timeline
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="w-full whitespace-nowrap">
            <Table>
              <TableHeader>
                <TableRow className="border-white/5 bg-secondary/20">
                  <TableHead className="text-[10px] uppercase font-bold min-w-[110px]">Date</TableHead>
                  <TableHead className="text-[10px] uppercase font-bold min-w-[150px]">Timeline (IN/OUT)</TableHead>
                  <TableHead className="text-[10px] uppercase font-bold">Status</TableHead>
                  <TableHead className="text-[10px] uppercase font-bold text-orange-500">Late</TableHead>
                  <TableHead className="text-[10px] uppercase font-bold text-yellow-500">Early Go</TableHead>
                  <TableHead className="text-[10px] uppercase font-bold text-green-500">Overtime</TableHead>
                  <TableHead className="text-[10px] uppercase font-bold text-right text-primary">Exact Work</TableHead>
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
                      <TableCell className="text-muted-foreground font-bold text-[11px]">{log.date}</TableCell>
                      <TableCell className="text-[11px]">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-bold uppercase tracking-tight">IN: {formatToAMPM(log.clockIn)}</span>
                          <span className="text-muted-foreground uppercase tracking-tight">OUT: {log.clockOut ? formatToAMPM(log.clockOut) : '--:--'}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`text-[9px] uppercase font-bold border-none px-2 py-0.5 rounded-md ${getStatusStyle(log.status)}`}>
                          {log.status.replace('-', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-[11px] text-orange-500/80 font-bold">{metrics.lateMins > 0 ? formatDuration(metrics.lateMins) : '-'}</TableCell>
                      <TableCell className="text-[11px] text-yellow-500/80 font-bold">{metrics.earlyGoMins > 0 ? formatDuration(metrics.earlyGoMins) : '-'}</TableCell>
                      <TableCell className="text-[11px] text-green-500/80 font-bold">{metrics.overtimeMins > 0 ? formatDuration(metrics.overtimeMins) : '-'}</TableCell>
                      <TableCell className="text-right text-primary text-[11px] font-bold">{formatDuration(metrics.exactMins)}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
          {!logsLoading && sortedLogs.length === 0 && (
            <div className="py-20 text-center text-muted-foreground font-medium text-sm">
              No historical data available for this profile.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatItem({ title, value, icon, color }: { title: string, value: string, icon: React.ReactNode, color: string }) {
  return (
    <Card className="glass-card border-white/5 bg-secondary/10 p-4">
      <div className="flex items-center gap-2 mb-1.5">
        {icon}
        <span className="text-[9px] uppercase text-muted-foreground font-bold tracking-widest">{title}</span>
      </div>
      <div className={`text-xl md:text-2xl font-bold font-headline ${color}`}>
        {value}
      </div>
    </Card>
  );
}
