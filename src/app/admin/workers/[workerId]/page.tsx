'use client';

import { useParams } from 'next/navigation';
import { useDoc, useFirestore, useCollection } from '@/firebase';
import { doc, query, collection, where } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Calendar, Wallet, Clock, AlertTriangle, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format, parse, startOfMonth, endOfMonth, isWithinInterval, differenceInMinutes, isAfter, isBefore } from 'date-fns';
import { Badge } from '@/components/ui/badge';

export default function WorkerDetails() {
  const { workerId } = useParams();
  const firestore = useFirestore();

  const workerDocRef = useMemo(() => firestore ? doc(firestore, 'employees', workerId as string) : null, [firestore, workerId]);
  const { data: worker, loading: workerLoading } = useDoc(workerDocRef);

  const attendanceQuery = useMemo(() => {
    if (!firestore || !workerId) return null;
    // Removed orderBy to avoid requiring manual composite indexes in Firestore for MVP
    return query(
      collection(firestore, 'attendance'),
      where('employeeId', '==', workerId)
    );
  }, [firestore, workerId]);

  const { data: logs, loading: logsLoading } = useCollection(attendanceQuery);

  // Client-side sorting for reliability
  const sortedLogs = useMemo(() => {
    if (!logs) return [];
    return [...logs].sort((a, b) => b.date.localeCompare(a.date));
  }, [logs]);

  const formatDuration = (mins: number) => {
    if (!mins || mins <= 0) return '-';
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  const payrollSummary = useMemo(() => {
    const defaults = {
      daysWorked: 0,
      lates: 0,
      veryLates: 0,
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

    const daysWorked = monthlyLogs.length;
    
    // Financial Logic: 30-day working month
    const workingDaysInMonth = 30;
    const dailyRate = (Number(worker.salary) || 0) / workingDaysInMonth;
    const baseEarned = dailyRate * daysWorked;
    
    // Penalties in PKR
    const latePenaltyCount = monthlyLogs.filter(log => log.status === 'late').length;
    const veryLatePenaltyCount = monthlyLogs.filter(log => log.status === 'very-late').length;
    const totalDeductions = (latePenaltyCount * 500) + (veryLatePenaltyCount * 1000);
    
    const netSalary = Math.max(0, baseEarned - totalDeductions);

    return {
      daysWorked,
      lates: latePenaltyCount,
      veryLates: veryLatePenaltyCount,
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

  const calculateDetailedMetrics = (log: any) => {
    if (!worker || !log.clockIn) return { lateMins: 0, earlyMins: 0, overtimeMins: 0 };

    try {
      const clockInTime = parse(`${log.date} ${log.clockIn}`, 'yyyy-MM-dd HH:mm', new Date());
      const targetInTime = parse(`${log.date} ${worker.targetClockIn}`, 'yyyy-MM-dd HH:mm', new Date());
      
      let lateMins = 0;
      let earlyMins = 0;
      let overtimeMins = 0;

      // Late Arrival Calculation
      if (isAfter(clockInTime, targetInTime)) {
        lateMins = differenceInMinutes(clockInTime, targetInTime);
      } 
      // Early Arrival Calculation (Arrived before shift start)
      else if (isBefore(clockInTime, targetInTime)) {
        earlyMins = differenceInMinutes(targetInTime, clockInTime);
      }

      // Overtime Calculation
      if (log.clockOut) {
        const clockOutTime = parse(`${log.date} ${log.clockOut}`, 'yyyy-MM-dd HH:mm', new Date());
        const targetOutTime = parse(`${log.date} ${worker.targetClockOut}`, 'yyyy-MM-dd HH:mm', new Date());
        
        if (isAfter(clockOutTime, targetOutTime)) {
          overtimeMins = differenceInMinutes(clockOutTime, targetOutTime);
        }
      }

      return { lateMins, earlyMins, overtimeMins };
    } catch (e) {
      return { lateMins: 0, earlyMins: 0, overtimeMins: 0 };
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

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'on-time': return 'On Time';
      case 'late': return 'Late';
      case 'very-late': return 'Very Late';
      case 'early-departure': return 'Early Shift';
      default: return status.replace('-', ' ');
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
      <header className="flex items-center gap-4">
        <Link href="/admin/workers">
          <Button variant="ghost" size="icon" className="rounded-full hover:bg-secondary"><ArrowLeft className="w-5 h-5" /></Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold font-headline uppercase italic tracking-tighter">{worker.name}</h1>
          <p className="text-muted-foreground text-sm font-medium">{worker.email} • ID: {workerId}</p>
        </div>
      </header>

      {/* Summary Cards */}
      <section className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="glass-card border-primary/20 bg-primary/5 shadow-primary/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-[10px] uppercase text-muted-foreground font-black tracking-widest flex items-center gap-2">
              <Wallet className="w-3 h-3 text-primary" /> Net Monthly Payout
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black font-headline text-primary">
              PKR {payrollSummary.netSalary.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </div>
            <p className="text-[10px] text-muted-foreground mt-1 font-bold italic">Estimated for {payrollSummary.currentMonth}</p>
          </CardContent>
        </Card>

        <Card className="glass-card border-white/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-[10px] uppercase text-muted-foreground font-black tracking-widest flex items-center gap-2">
              <Calendar className="w-3 h-3 text-accent" /> Active Days
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black font-headline">
              {payrollSummary.daysWorked} <span className="text-sm font-medium text-muted-foreground">/ 30</span>
            </div>
            <p className="text-[10px] text-muted-foreground mt-1 font-medium">Days clocked this month</p>
          </CardContent>
        </Card>

        <Card className="glass-card border-white/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-[10px] uppercase text-muted-foreground font-black tracking-widest flex items-center gap-2">
              <AlertTriangle className="w-3 h-3 text-orange-500" /> Tardiness Logs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black font-headline text-orange-500">
              {payrollSummary.lates + payrollSummary.veryLates}
            </div>
            <p className="text-[10px] text-muted-foreground mt-1 font-medium">Late & Very Late arrivals</p>
          </CardContent>
        </Card>

        <Card className="glass-card border-white/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-[10px] uppercase text-muted-foreground font-black tracking-widest flex items-center gap-2">
              <Clock className="w-3 h-3 text-destructive" /> Penalties
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black font-headline text-destructive">
              -PKR {payrollSummary.totalDeductions.toLocaleString()}
            </div>
            <p className="text-[10px] text-muted-foreground mt-1 font-medium">PKR 500 per Late occurrence</p>
          </CardContent>
        </Card>
      </section>

      {/* Attendance History */}
      <Card className="glass-card border-white/5 overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between bg-secondary/10 border-b border-white/5">
          <CardTitle className="text-lg font-headline flex items-center gap-2 italic uppercase tracking-tighter">
            <Calendar className="w-5 h-5 text-accent" /> Shift Intelligence Matrix
          </CardTitle>
          <div className="hidden md:flex gap-4 text-[9px] uppercase font-black text-muted-foreground">
            <div className="flex items-center gap-1.5"><span className="w-2 h-2 bg-primary rounded-full" /> Early Arrival</div>
            <div className="flex items-center gap-1.5"><span className="w-2 h-2 bg-orange-500 rounded-full" /> Late Arrival</div>
            <div className="flex items-center gap-1.5"><span className="w-2 h-2 bg-green-500 rounded-full" /> Overtime</div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-white/5 bg-secondary/20 hover:bg-secondary/20">
                <TableHead className="text-[10px] uppercase font-black">Date</TableHead>
                <TableHead className="text-[10px] uppercase font-black">Timeline (IN/OUT)</TableHead>
                <TableHead className="text-[10px] uppercase font-black">Status</TableHead>
                <TableHead className="text-[10px] uppercase font-black text-orange-500">Late Duration</TableHead>
                <TableHead className="text-[10px] uppercase font-black text-primary">Early Arrival</TableHead>
                <TableHead className="text-[10px] uppercase font-black text-green-500">Overtime</TableHead>
                <TableHead className="text-[10px] uppercase font-black text-right">Total Worked</TableHead>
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
                const metrics = calculateDetailedMetrics(log);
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
                        {getStatusLabel(log.status)}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-[11px] text-orange-500/70 font-bold">
                      {metrics.lateMins > 0 ? formatDuration(metrics.lateMins) : '-'}
                    </TableCell>
                    <TableCell className="font-mono text-[11px] text-primary/70 font-bold">
                      {metrics.earlyMins > 0 ? formatDuration(metrics.earlyMins) : '-'}
                    </TableCell>
                    <TableCell className="font-mono text-[11px] text-green-500/70 font-bold">
                      {metrics.overtimeMins > 0 ? formatDuration(metrics.overtimeMins) : '-'}
                    </TableCell>
                    <TableCell className="text-right font-mono text-accent text-[11px] font-black">
                      {log.workedMinutes ? formatDuration(log.workedMinutes) : '--'}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          {!logsLoading && sortedLogs.length === 0 && (
            <div className="py-20 text-center flex flex-col items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-secondary/50 flex items-center justify-center text-muted-foreground">
                <Calendar className="w-6 h-6" />
              </div>
              <p className="text-sm text-muted-foreground italic font-medium">No shift history found for this worker.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
