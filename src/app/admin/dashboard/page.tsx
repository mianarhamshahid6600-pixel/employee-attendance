'use client';

import { useCollection, useFirestore } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Users, 
  Plus, 
  AlertCircle, 
  Clock, 
  BarChart3, 
  Wallet, 
  TrendingUp, 
  Target,
  PieChart as PieChartIcon,
  Activity
} from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { 
  format, 
  parse, 
  startOfMonth, 
  endOfMonth, 
  isWithinInterval, 
  differenceInMinutes, 
  isBefore, 
  addDays,
  getDay
} from 'date-fns';
import { 
  Bar, 
  BarChart, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Legend,
  Cell,
  Pie,
  PieChart
} from 'recharts';

const DAYS_MAP: Record<string, number> = {
  "Sunday": 0, "Monday": 1, "Tuesday": 2, "Wednesday": 3, "Thursday": 4, "Friday": 5, "Saturday": 6
};

const COLORS = ['#6366f1', '#f59e0b', '#10b981', '#ef4444', '#06b6d4'];

export default function AdminDashboard() {
  const firestore = useFirestore();

  const workersQuery = useMemo(() => firestore ? query(collection(firestore, 'employees'), orderBy('name', 'asc')) : null, [firestore]);
  const attendanceQuery = useMemo(() => firestore ? query(collection(firestore, 'attendance'), orderBy('date', 'desc')) : null, [firestore]);

  const { data: workers } = useCollection(workersQuery);
  const { data: attendance } = useCollection(attendanceQuery);

  // Helper for metrics (Matching the high-precision logic from worker detail page)
  const calculateShiftMetrics = (log: any, employee: any) => {
    if (!employee || !log.clockIn) return { lateMins: 0, earlyGoMins: 0, overtimeMins: 0, exactMins: 0 };
    try {
      const baseDate = parse(log.date, 'yyyy-MM-dd', new Date());
      const logDayIndex = getDay(baseDate);
      const isHoliday = logDayIndex === (DAYS_MAP[employee.weeklyHoliday] ?? 0);

      let targetIn = parse(employee.targetClockIn, 'HH:mm', baseDate);
      let targetOut = parse(employee.targetClockOut, 'HH:mm', baseDate);
      if (isBefore(targetOut, targetIn)) targetOut = addDays(targetOut, 1);
      const scheduledDuration = differenceInMinutes(targetOut, targetIn);

      let actualIn = parse(log.clockIn, 'HH:mm', baseDate);
      let actualOut = log.clockOut ? parse(log.clockOut, 'HH:mm', baseDate) : null;
      if (actualOut && isBefore(actualOut, actualIn)) actualOut = addDays(actualOut, 1);

      let lateMins = 0;
      if (!isHoliday && !log.isEvent && isAfterCheck(actualIn, targetIn)) {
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
          if (isBefore(actualOut, targetOut)) earlyGoMins = differenceInMinutes(targetOut, actualOut);
          if (exactMins > scheduledDuration) overtimeMins = exactMins - scheduledDuration;
        }
      }
      return { lateMins, earlyGoMins, overtimeMins, exactMins };
    } catch (e) {
      return { lateMins: 0, earlyGoMins: 0, overtimeMins: 0, exactMins: 0 };
    }
  };

  const isAfterCheck = (d1: Date, d2: Date) => d1.getTime() > d2.getTime();

  // Aggregated Data for Charts and KPIs
  const dashboardStats = useMemo(() => {
    if (!workers || !attendance) return { totalPayroll: 0, workerData: [], statusMix: [] };

    const start = startOfMonth(new Date());
    const end = endOfMonth(new Date());

    const workerAggregates = workers.map(worker => {
      const logs = attendance.filter(a => 
        a.employeeId === worker.id && 
        isWithinInterval(parse(a.date, 'yyyy-MM-dd', new Date()), { start, end })
      );

      // Hourly Rate Calculation (No rounding)
      const baseDate = new Date();
      let tIn = parse(worker.targetClockIn, 'HH:mm', baseDate);
      let tOut = parse(worker.targetClockOut, 'HH:mm', baseDate);
      if (isBefore(tOut, tIn)) tOut = addDays(tOut, 1);
      const scheduledHrs = differenceInMinutes(tOut, tIn) / 60 || 8;
      const hourlyRate = (Number(worker.salary) / 30) / scheduledHrs;

      let totalMins = 0, totalLate = 0, totalEarly = 0, totalOT = 0;
      logs.forEach(l => {
        const m = calculateShiftMetrics(l, worker);
        totalMins += m.exactMins;
        totalLate += m.lateMins;
        totalEarly += m.earlyGoMins;
        totalOT += m.overtimeMins;
      });

      const hoursPay = (totalMins / 60) * hourlyRate;
      const deductions = ((totalLate + totalEarly) / 60) * hourlyRate;
      const netPayable = Math.max(0, hoursPay - deductions);

      return {
        name: worker.name,
        workedHours: Number((totalMins / 60).toFixed(2)),
        overtimeHours: Number((totalOT / 60).toFixed(2)),
        lateMinutes: totalLate,
        earlyMinutes: totalEarly,
        netPayable: Number(netPayable.toFixed(2)),
        avatar: worker.name[0]
      };
    });

    const statusCounts = attendance.slice(0, 100).reduce((acc: any, curr) => {
      const status = curr.status.split('-').map((s: string) => s.charAt(0).toUpperCase() + s.slice(1)).join(' ');
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {});

    const statusMix = Object.entries(statusCounts).map(([name, value]) => ({ name, value }));
    const totalPayroll = workerAggregates.reduce((acc, curr) => acc + curr.netPayable, 0);

    return { totalPayroll, workerData: workerAggregates, statusMix };
  }, [workers, attendance]);

  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const todayAttendance = attendance?.filter(a => a.date === todayStr).length || 0;

  return (
    <div className="p-4 md:p-8 space-y-8 font-body">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight uppercase tracking-tighter italic">
            Ops <span className="text-primary">Intelligence</span>
          </h1>
          <p className="text-muted-foreground text-sm font-medium">Global workforce financial & performance overview.</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <Link href="/admin/workers" className="flex-1 sm:flex-initial">
            <Button className="w-full rounded-xl bg-primary hover:bg-primary/90 font-bold px-6">
              <Plus className="w-4 h-4 mr-2" /> Enroll Worker
            </Button>
          </Link>
        </div>
      </header>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          label="Total Staff" 
          value={workers?.length || 0} 
          sub="Active Headcount"
          icon={<Users className="w-4 h-4 text-primary" />} 
        />
        <StatCard 
          label="Monthly Payroll Liability" 
          value={`PKR ${dashboardStats.totalPayroll.toLocaleString(undefined, { maximumFractionDigits: 0 })}`} 
          sub="Current Month Net"
          icon={<Wallet className="w-4 h-4 text-green-500" />} 
        />
        <StatCard 
          label="Today's Activity" 
          value={todayAttendance} 
          sub="Clocked Shifts Today"
          icon={<Clock className="w-4 h-4 text-accent" />} 
        />
        <StatCard 
          label="Operational Alerts" 
          value={attendance?.filter(a => a.status === 'late' || a.status === 'very-late').length || 0} 
          sub="Lateness Instances"
          icon={<AlertCircle className="w-4 h-4 text-destructive" />} 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Bar Chart */}
        <Card className="lg:col-span-2 glass-card border-white/5">
          <CardHeader>
            <CardTitle className="text-lg font-bold flex items-center gap-2 uppercase tracking-tight">
              <Activity className="w-5 h-5 text-primary" /> Performance Matrix
            </CardTitle>
            <CardDescription className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Labor hours vs penalties per worker</CardDescription>
          </CardHeader>
          <CardContent className="h-[400px] mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dashboardStats.workerData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                <XAxis 
                  dataKey="name" 
                  stroke="#888888" 
                  fontSize={10} 
                  tickLine={false} 
                  axisLine={false} 
                  tickFormatter={(val) => val.split(' ')[0]} 
                />
                <YAxis stroke="#888888" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip 
                  cursor={{fill: 'rgba(255,255,255,0.02)'}}
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #ffffff10', borderRadius: '12px' }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '10px', paddingTop: '20px', textTransform: 'uppercase', fontWeight: 'bold' }} />
                <Bar dataKey="workedHours" name="Work Hours" fill="#6366f1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="overtimeHours" name="OT Hours" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="lateMinutes" name="Late (Min)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Pie Chart */}
        <Card className="glass-card border-white/5">
          <CardHeader>
            <CardTitle className="text-lg font-bold flex items-center gap-2 uppercase tracking-tight">
              <PieChartIcon className="w-5 h-5 text-accent" /> Attendance Mix
            </CardTitle>
            <CardDescription className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Global punctuality distribution</CardDescription>
          </CardHeader>
          <CardContent className="h-[400px] flex flex-col items-center justify-center">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={dashboardStats.statusMix}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {dashboardStats.statusMix.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #ffffff10', borderRadius: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="grid grid-cols-2 gap-x-6 gap-y-2 mt-4 w-full px-4">
              {dashboardStats.statusMix.map((entry, index) => (
                <div key={entry.name} className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                  <span className="text-[10px] font-bold uppercase tracking-tighter text-muted-foreground truncate">{entry.name}</span>
                  <span className="text-[10px] font-black ml-auto">{entry.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Financial Net Pay Graph */}
        <Card className="glass-card border-white/5 lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-lg font-bold flex items-center gap-2 uppercase tracking-tight">
              <Target className="w-5 h-5 text-green-500" /> Payroll Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dashboardStats.workerData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" horizontal={false} />
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" stroke="#888888" fontSize={10} tickLine={false} axisLine={false} width={80} />
                <Tooltip 
                  cursor={{fill: 'rgba(255,255,255,0.02)'}}
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #ffffff10', borderRadius: '12px' }}
                />
                <Bar dataKey="netPayable" name="Net Pay" fill="#10b981" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Recent Activity List */}
        <Card className="lg:col-span-2 glass-card border-white/5">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-lg font-bold flex items-center gap-2 uppercase tracking-tight">
                <TrendingUp className="w-5 h-5 text-accent" /> Recent Activity
              </CardTitle>
            </div>
            <Link href="/admin/analytics">
              <Button variant="ghost" size="sm" className="text-[10px] uppercase font-black tracking-widest hover:bg-primary/10">Full History</Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {!attendance || attendance.length === 0 ? (
              <div className="py-20 text-center text-muted-foreground font-medium italic text-sm">No activity recorded today.</div>
            ) : (
              attendance.slice(0, 6).map(log => {
                const worker = workers?.find(w => w.id === log.employeeId);
                const statusStyle = log.status === 'on-time' ? 'bg-green-500/10 text-green-500' : 'bg-orange-500/10 text-orange-500';
                return (
                  <div key={log.id} className="flex items-center justify-between p-3 rounded-xl bg-secondary/20 border border-white/5 group hover:bg-secondary/40 transition-colors">
                    <div className="flex items-center gap-3">
                      <Avatar className="w-9 h-9 border border-primary/20 bg-background">
                        <AvatarFallback className="text-xs font-bold text-primary">{worker?.name?.[0]}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-bold tracking-tight">{worker?.name || 'Unknown'}</p>
                        <p className="text-[10px] text-muted-foreground font-medium">{log.date} • {formatToAMPM(log.clockIn)}</p>
                      </div>
                    </div>
                    <div className={`text-[9px] px-2 py-0.5 rounded-md font-bold uppercase tracking-wider ${statusStyle}`}>
                      {log.status.split('-')[0]}
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ label, value, sub, icon }: { label: string, value: string | number, sub: string, icon: React.ReactNode }) {
  return (
    <Card className="p-5 glass-card border-white/5 relative overflow-hidden group hover:border-primary/30 transition-all">
      <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform">
        {icon}
      </div>
      <div className="space-y-1">
        <p className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">{label}</p>
        <div className="text-2xl font-black font-headline tracking-tighter italic">{value}</div>
        <p className="text-[9px] text-muted-foreground font-bold uppercase tracking-tight">{sub}</p>
      </div>
    </Card>
  );
}

function formatToAMPM(timeStr: string) {
  if (!timeStr) return '--:--';
  try {
    return format(parse(timeStr, 'HH:mm', new Date()), 'hh:mm a');
  } catch (e) {
    return timeStr;
  }
}
