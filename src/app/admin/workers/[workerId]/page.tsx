'use client';

import { useParams } from 'next/navigation';
import { useDoc, useFirestore, useCollection } from '@/firebase';
import { doc, query, collection, where, orderBy } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Calendar, User, Wallet, Clock, AlertTriangle, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format, parse, startOfMonth, endOfMonth, isWithinInterval, differenceInMinutes, isAfter, isBefore } from 'date-fns';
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

  const formatDuration = (mins: number) => {
    if (mins <= 0) return '0m';
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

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
    
    // Financial Logic: 30-day working month
    const workingDaysInMonth = 30;
    const dailyRate = (worker.salary || 0) / workingDaysInMonth;
    const baseEarned = dailyRate * daysWorked;
    
    // Penalties adjusted for PKR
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

    const baseDate = parse(log.date, 'yyyy-MM-dd', new Date());
    const clockInTime = parse(`${log.date} ${log.clockIn}`, 'yyyy-MM-dd HH:mm', new Date());
    const targetInTime = parse(`${log.date} ${worker.targetClockIn}`, 'yyyy-MM-dd HH:mm', new Date());
    
    let lateMins = 0;
    let earlyMins = 0;
    let overtimeMins = 0;

    // Late Arrival Calculation
    if (isAfter(clockInTime, targetInTime)) {
      lateMins = differenceInMinutes(clockInTime, targetInTime);
    } 
    // Early Arrival Calculation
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

  if (!worker) return <div className="p-20 text-center text-muted-foreground italic">Retrieving employee file...</div>;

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

      {/* Summary Cards */}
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
              <Calendar className="w-3 h-3" /> Days Clocked
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black font-headline">
              {payrollSummary?.daysWorked} / 30
            </div>
            <p className="text-[10px] text-muted-foreground mt-1">Active working days</p>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase text-muted-foreground flex items-center gap-2">
              <AlertTriangle className="w-3 h-3 text-orange-500" /> Late Logs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black font-headline text-orange-500">
              {payrollSummary?.lates}
            </div>
            <p className="text-[10px] text-muted-foreground mt-1">Exceeding 30m grace period</p>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase text-muted-foreground flex items-center gap-2">
              <Clock className="w-3 h-3 text-red-500" /> Deductions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black font-headline text-destructive">
              -PKR {payrollSummary?.totalDeductions.toLocaleString()}
            </div>
            <p className="text-[10px] text-muted-foreground mt-1">Penalty for late arrivals</p>
          </CardContent>
        </Card>
      </section>

      <div className="grid grid-cols-1 gap-8">
        {/* Attendance History */}
        <Card className="glass-card">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg font-headline flex items-center gap-2">
              <Calendar className="w-5 h-5 text-accent" /> Shift Performance Matrix
            </CardTitle>
            <div className="flex gap-4 text-[10px] uppercase font-bold text-muted-foreground">
              <div className="flex items-center gap-1"><span className="w-2 h-2 bg-primary rounded-full" /> Early Arrival</div>
              <div className="flex items-center gap-1"><span className="w-2 h-2 bg-orange-500 rounded-full" /> Late Arrival</div>
              <div className="flex items-center gap-1"><span className="w-2 h-2 bg-green-500 rounded-full" /> Overtime</div>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow className="border-white/5 bg-secondary/20">
                  <TableHead>Date</TableHead>
                  <TableHead>Clock In/Out</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-orange-500">Late Duration</TableHead>
                  <TableHead className="text-primary">Early Arrival</TableHead>
                  <TableHead className="text-green-500">Overtime</TableHead>
                  <TableHead className="text-right">Worked</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs?.map(log => {
                  const metrics = calculateDetailedMetrics(log);
                  return (
                    <TableRow key={log.id} className="border-white/5 hover:bg-white/[0.02]">
                      <TableCell className="text-muted-foreground font-medium text-xs">{log.date}</TableCell>
                      <TableCell className="font-mono text-[10px]">
                        <div className="flex flex-col">
                          <span>IN: {formatToAMPM(log.clockIn)}</span>
                          <span className="text-muted-foreground/60">OUT: {log.clockOut ? formatToAMPM(log.clockOut) : '--:--'}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`text-[9px] uppercase font-black border-none px-2 py-0.5 ${getStatusStyle(log.status)}`}>
                          {log.status.replace('-', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-[11px] text-orange-500/80">
                        {metrics.lateMins > 0 ? formatDuration(metrics.lateMins) : '-'}
                      </TableCell>
                      <TableCell className="font-mono text-[11px] text-primary/80">
                        {metrics.earlyMins > 0 ? formatDuration(metrics.earlyMins) : '-'}
                      </TableCell>
                      <TableCell className="font-mono text-[11px] text-green-500/80">
                        {metrics.overtimeMins > 0 ? formatDuration(metrics.overtimeMins) : '-'}
                      </TableCell>
                      <TableCell className="text-right font-mono text-accent text-[11px] font-bold">
                        {log.workedMinutes ? formatDuration(log.workedMinutes) : '--'}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            {(!logs || logs.length === 0) && (
              <div className="py-20 text-center text-muted-foreground italic">No shift history found.</div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
