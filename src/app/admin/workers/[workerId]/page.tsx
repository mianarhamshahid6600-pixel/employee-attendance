'use client';

import { useParams } from 'next/navigation';
import { useDoc, useFirestore, useCollection } from '@/firebase';
import { doc, query, collection, where, updateDoc } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Clock, History, Timer, TrendingUp, Loader2, Star, Sparkles, Receipt, Wallet, AlertCircle, MoreVertical, Ban } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { format, parse, startOfMonth, endOfMonth, isWithinInterval, differenceInMinutes, isAfter, isBefore, addDays, getDay } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useToast } from '@/hooks/use-toast';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';

const DAYS_MAP: Record<string, number> = {
  "Sunday": 0, "Monday": 1, "Tuesday": 2, "Wednesday": 3, "Thursday": 4, "Friday": 5, "Saturday": 6
};

export default function WorkerDetails() {
  const params = useParams();
  const workerId = params?.workerId as string;
  
  const firestore = useFirestore();
  const { toast } = useToast();
  const [loadingRecordId, setLoadingRecordId] = useState<string | null>(null);

  const workerDocRef = useMemo(() => {
    if (!firestore || !workerId) return null;
    return doc(firestore, 'employees', workerId);
  }, [firestore, workerId]);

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

  const updateLogTag = async (logId: string, tag: 'overtime' | 'absent' | 'none') => {
    if (!firestore) return;
    setLoadingRecordId(logId);
    
    const recordRef = doc(firestore, 'attendance', logId);
    const updateData = { 
      isEvent: tag === 'overtime',
      isAbsent: tag === 'absent'
    };
    
    updateDoc(recordRef, updateData)
      .then(() => {
        toast({ 
          title: "Timeline Updated", 
          description: tag === 'overtime' ? "Marked as Overtime Event." : tag === 'absent' ? "Marked as Absent Event (Deduction active)." : "Special tags cleared." 
        });
      })
      .catch(async (err) => {
        const error = new FirestorePermissionError({
          path: recordRef.path,
          operation: 'update',
          requestResourceData: updateData,
        });
        errorEmitter.emit('permission-error', error);
      })
      .finally(() => setLoadingRecordId(null));
  };

  const formatDuration = (mins: number) => {
    if (mins === undefined || mins === null || mins <= 0) return '0m';
    const h = Math.floor(mins / 60);
    const m = Math.round(mins % 60);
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
    if (!employee || !log.clockIn) return { lateMins: 0, earlyGoMins: 0, overtimeMins: 0, exactMins: 0, isHoliday: false };

    try {
      const baseDate = parse(log.date, 'yyyy-MM-dd', new Date());
      const logDayIndex = getDay(baseDate);
      const holidayDayIndex = DAYS_MAP[employee.weeklyHoliday] ?? 0;
      const isHoliday = logDayIndex === holidayDayIndex;

      let targetIn = parse(employee.targetClockIn, 'HH:mm', baseDate);
      let targetOut = parse(employee.targetClockOut, 'HH:mm', baseDate);
      if (isBefore(targetOut, targetIn)) {
        targetOut = addDays(targetOut, 1);
      }
      const scheduledDuration = differenceInMinutes(targetOut, targetIn);

      let actualIn = parse(log.clockIn, 'HH:mm', baseDate);
      let actualOut = log.clockOut ? parse(log.clockOut, 'HH:mm', baseDate) : null;
      
      if (actualOut && isBefore(actualOut, actualIn)) {
        actualOut = addDays(actualOut, 1);
      }

      let lateMins = 0;
      if (!isHoliday && !log.isEvent && isAfter(actualIn, targetIn)) {
        lateMins = differenceInMinutes(actualIn, targetIn);
      }

      let earlyGoMins = 0;
      let overtimeMins = 0;
      let exactMins = 0;

      if (actualOut) {
        exactMins = differenceInMinutes(actualOut, actualIn);
        if (isHoliday || log.isEvent) {
          overtimeMins = exactMins;
        } else {
          // Overtime calculation: Early arrival + Late stay
          if (isBefore(actualIn, targetIn)) {
            overtimeMins += differenceInMinutes(targetIn, actualIn);
          }
          if (isAfter(actualOut, targetOut)) {
            overtimeMins += differenceInMinutes(actualOut, targetOut);
          }
          
          // Early Departure
          if (isBefore(actualOut, targetOut)) {
            earlyGoMins = Math.max(0, differenceInMinutes(targetOut, actualOut));
          }
        }
      } else {
        // Handle case where session is still active but they arrived early
        if (isBefore(actualIn, targetIn)) {
           overtimeMins += differenceInMinutes(targetIn, actualIn);
        }
      }

      if (log.isAbsent) {
        return { lateMins, earlyGoMins: 0, overtimeMins: 0, exactMins: 0, isHoliday, isAbsentOverride: true, scheduledDuration };
      }

      return { lateMins, earlyGoMins, overtimeMins, exactMins, isHoliday };
    } catch (e) {
      return { lateMins: 0, earlyGoMins: 0, overtimeMins: 0, exactMins: 0, isHoliday: false };
    }
  };

  const payrollSummary = useMemo(() => {
    const defaults = {
      daysWorked: 0,
      totalLateMins: 0,
      totalEarlyMins: 0,
      totalOvertimeMins: 0,
      totalExactMins: 0,
      basePotential: 0,
      overtimeEarned: 0,
      totalDeductions: 0,
      netSalary: 0,
      hourlyRate: 0,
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

    const baseDate = new Date();
    let targetIn = parse(worker.targetClockIn, 'HH:mm', baseDate);
    let targetOut = parse(worker.targetClockOut, 'HH:mm', baseDate);
    if (isBefore(targetOut, targetIn)) {
      targetOut = addDays(targetOut, 1);
    }
    const scheduledMins = differenceInMinutes(targetOut, targetIn);
    const scheduledHours = scheduledMins / 60 || 8;

    const monthlyBase = Number(worker.salary) || 0;
    const dailyRate = monthlyBase / 30;
    const hourlyRate = dailyRate / scheduledHours;
    
    let totalLateMins = 0;
    let totalEarlyMins = 0;
    let totalOvertimeMins = 0;
    let totalExactMins = 0;
    let totalAbsentPenaltyMins = 0;

    monthlyLogs.forEach(log => {
      const metrics = calculateShiftMetrics(log, worker) as any;
      totalLateMins += metrics.lateMins;
      totalEarlyMins += metrics.earlyGoMins;
      totalOvertimeMins += metrics.overtimeMins;
      totalExactMins += metrics.exactMins;
      
      if (metrics.isAbsentOverride) {
        totalAbsentPenaltyMins += metrics.scheduledDuration;
      }
    });

    // Earnings = Potential earnings for the days they appeared - Late/Early deductions + Overtime
    const basePotential = monthlyLogs.length * dailyRate;
    const totalDeductions = ((totalLateMins + totalEarlyMins + totalAbsentPenaltyMins) / 60) * hourlyRate;
    const overtimeEarned = (totalOvertimeMins / 60) * hourlyRate;
    const netSalary = Math.max(0, basePotential + overtimeEarned - totalDeductions);

    return {
      daysWorked: monthlyLogs.length,
      totalLateMins,
      totalEarlyMins,
      totalOvertimeMins,
      totalExactMins,
      basePotential,
      overtimeEarned,
      totalDeductions,
      netSalary,
      hourlyRate,
    };
  }, [worker, logs]);

  const getStatusStyle = (status: string, isAbsent?: boolean) => {
    if (isAbsent) return 'bg-destructive/10 text-destructive border-destructive/20';
    switch (status) {
      case 'on-time': return 'bg-green-500/10 text-green-500';
      case 'late': return 'bg-orange-500/10 text-orange-500';
      case 'very-late': return 'bg-red-500/10 text-red-500';
      case 'early-departure': return 'bg-yellow-500/10 text-yellow-500';
      case 'overtime': return 'bg-primary/10 text-primary';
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
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/admin/workers">
              <Button variant="ghost" size="icon" className="rounded-full shrink-0 h-9 w-9"><ArrowLeft className="w-5 h-5" /></Button>
            </Link>
            <div className="min-w-0">
              <h1 className="text-2xl md:text-3xl font-bold font-headline uppercase tracking-tighter truncate">{worker.name}</h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground text-[10px] font-bold uppercase tracking-wider mt-0.5">
                <div className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-primary" /> <span>{formatToAMPM(worker.targetClockIn)} - {formatToAMPM(worker.targetClockOut)}</span></div>
                <div className="flex items-center gap-1.5"><Star className="w-3.5 h-3.5 text-orange-500" /> <span>Holiday: {worker.weeklyHoliday}</span></div>
              </div>
            </div>
          </div>
          <ThemeToggle />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="lg:col-span-2 bg-primary/5 border-primary/20 p-6 rounded-2xl shadow-xl shadow-primary/5 flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="space-y-1 text-center md:text-left">
              <p className="text-[10px] uppercase font-black text-primary/70 tracking-widest">Net Payout Prediction</p>
              <div className="text-4xl md:text-5xl font-bold font-headline text-primary tracking-tighter">
                PKR {payrollSummary.netSalary.toLocaleString(undefined, { maximumFractionDigits: 2 })}
              </div>
              <p className="text-[9px] text-muted-foreground font-bold">Based on {payrollSummary.daysWorked} days of activity this month</p>
            </div>
            <div className="flex flex-col gap-2 w-full md:w-auto">
              <div className="flex items-center justify-between gap-8 text-[11px] font-bold border-b border-primary/10 pb-1">
                <span className="text-muted-foreground">Worker Hours Pay</span>
                <span>PKR {payrollSummary.basePotential.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
              </div>
              <div className="flex items-center justify-between gap-8 text-[11px] font-bold border-b border-primary/10 pb-1 text-green-500">
                <span className="flex items-center gap-1"><TrendingUp className="w-3 h-3" /> Overtime</span>
                <span>+PKR {payrollSummary.overtimeEarned.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
              </div>
              <div className="flex items-center justify-between gap-8 text-[11px] font-bold text-destructive">
                <span className="flex items-center gap-1"><AlertCircle className="w-3 h-3" /> Deductions</span>
                <span>-PKR {payrollSummary.totalDeductions.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
              </div>
            </div>
          </Card>

          <Card className="bg-secondary/20 border-white/5 p-6 rounded-2xl flex flex-col justify-center">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-lg bg-background/50 border border-white/10"><Receipt className="w-5 h-5 text-accent" /></div>
              <div className="space-y-0.5">
                <p className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Contract Salary</p>
                <p className="text-xl font-bold font-headline">PKR {Number(worker.salary).toLocaleString()}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-background/50 border border-white/10"><Wallet className="w-5 h-5 text-primary" /></div>
              <div className="space-y-0.5">
                <p className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Hourly Rate</p>
                <p className="text-xl font-bold font-headline">PKR {payrollSummary.hourlyRate.toLocaleString(undefined, { minimumFractionDigits: 4, maximumFractionDigits: 4 })}</p>
              </div>
            </div>
          </Card>
        </div>
      </header>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <StatItem title="Late Mins" value={formatDuration(payrollSummary.totalLateMins)} icon={<Timer className="w-3.5 h-3.5 text-orange-500" />} color="text-orange-500" />
        <StatItem title="Early Go" value={formatDuration(payrollSummary.totalEarlyMins)} icon={<History className="w-3.5 h-3.5 text-yellow-500" />} color="text-yellow-500" />
        <StatItem title="Overtime" value={formatDuration(payrollSummary.totalOvertimeMins)} icon={<TrendingUp className="w-3.5 h-3.5 text-green-500" />} color="text-green-500" />
        <StatItem title="Exact Work" value={formatDuration(payrollSummary.totalExactMins)} icon={<Clock className="w-3.5 h-3.5 text-primary" />} color="text-primary" />
      </section>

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
                  <TableHead className="text-[10px] uppercase font-bold">Special Tag</TableHead>
                  <TableHead className="text-[10px] uppercase font-bold text-right text-primary">Work Log</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logsLoading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-32 text-center">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" />
                    </TableCell>
                  </TableRow>
                ) : sortedLogs.map(log => {
                  const metrics = calculateShiftMetrics(log, worker);
                  return (
                    <TableRow key={log.id} className={`border-white/5 hover:bg-white/[0.03] transition-colors ${metrics.isHoliday || log.isEvent || log.isAbsent ? 'bg-orange-500/[0.03]' : ''}`}>
                      <TableCell className="text-muted-foreground font-bold text-[11px]">
                        <div className="flex flex-col">
                          <span>{log.date}</span>
                          {metrics.isHoliday && <span className="text-[8px] text-orange-500 uppercase tracking-tighter font-black">Weekly Holiday</span>}
                        </div>
                      </TableCell>
                      <TableCell className="text-[11px]">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-bold uppercase tracking-tight">IN: {formatToAMPM(log.clockIn)}</span>
                          <span className="text-muted-foreground uppercase tracking-tight">OUT: {log.clockOut ? formatToAMPM(log.clockOut) : '--:--'}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`text-[9px] uppercase font-bold border-none px-2 py-0.5 rounded-md ${getStatusStyle(log.status, log.isAbsent)}`}>
                          {log.isAbsent ? 'ABSENT' : log.status.replace('-', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-[11px] text-orange-500/80 font-bold">{metrics.lateMins > 0 ? formatDuration(metrics.lateMins) : '-'}</TableCell>
                      <TableCell className="text-[11px] text-yellow-500/80 font-bold">{metrics.earlyGoMins > 0 ? formatDuration(metrics.earlyGoMins) : '-'}</TableCell>
                      <TableCell className="text-[11px] text-green-500/80 font-bold">{metrics.overtimeMins > 0 ? formatDuration(metrics.overtimeMins) : '-'}</TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              disabled={loadingRecordId === log.id}
                              className={`h-7 px-2 text-[8px] font-black uppercase tracking-widest gap-1 rounded-md transition-all ${
                                log.isEvent || log.isAbsent
                                ? 'bg-accent/20 text-accent hover:bg-accent/30 border border-accent/20' 
                                : 'bg-secondary/20 text-muted-foreground hover:bg-secondary/40 border border-white/5'
                              }`}
                            >
                              {loadingRecordId === log.id ? <Loader2 className="w-3 h-3 animate-spin" /> : log.isAbsent ? <><Ban className="w-2.5 h-2.5" /> Absent</> : log.isEvent ? <><Sparkles className="w-2.5 h-2.5" /> Event</> : <><MoreVertical className="w-2.5 h-2.5" /> Mark</>}
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="glass-card">
                            <DropdownMenuItem onClick={() => updateLogTag(log.id, 'none')} className="text-[10px] font-bold uppercase tracking-wider">None (Default)</DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => updateLogTag(log.id, 'overtime')} className="text-[10px] font-bold uppercase tracking-wider text-primary">
                              <Sparkles className="w-3 h-3 mr-2" /> Mark Overtime
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => updateLogTag(log.id, 'absent')} className="text-[10px] font-bold uppercase tracking-wider text-destructive">
                              <Ban className="w-3 h-3 mr-2" /> Mark Absent
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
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
