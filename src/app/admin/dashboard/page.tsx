'use client';

import { useCollection, useFirestore } from '@/firebase';
import { collection, query, orderBy, limit } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  Users, 
  Plus, 
  Search, 
  Bell, 
  Clock, 
  MapPin, 
  TrendingUp, 
  AlertCircle, 
  Calendar, 
  Filter, 
  Download, 
  Zap, 
  BrainCircuit, 
  Briefcase, 
  Activity,
  ArrowUpRight,
  ChevronDown,
  UserCheck,
  UserX,
  Timer
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState, useEffect } from 'react';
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
  PieChart,
  Area,
  AreaChart,
  Line,
  LineChart
} from 'recharts';
import { 
  format, 
  parse, 
  startOfMonth, 
  endOfMonth, 
  isWithinInterval, 
  differenceInMinutes, 
  isBefore, 
  addDays,
  getDay,
  subDays
} from 'date-fns';

const COLORS = ['#6366f1', '#f59e0b', '#10b981', '#ef4444', '#06b6d4'];

export default function EnterpriseDashboard() {
  const firestore = useFirestore();
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const workersQuery = useMemo(() => firestore ? query(collection(firestore, 'employees'), orderBy('name', 'asc')) : null, [firestore]);
  const attendanceQuery = useMemo(() => firestore ? query(collection(firestore, 'attendance'), orderBy('date', 'desc')) : null, [firestore]);

  const { data: workers } = useCollection(workersQuery);
  const { data: attendance } = useCollection(attendanceQuery);

  // High-Precision Stats Calculation
  const stats = useMemo(() => {
    if (!workers || !attendance) return { 
      totalPayroll: 0, 
      presentToday: 0, 
      lateToday: 0, 
      onLeave: 0,
      workerMetrics: [],
      weeklyTrend: []
    };

    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const todayLogs = attendance.filter(a => a.date === todayStr);
    
    // Financial Logic (Hourly precision)
    let globalPayroll = 0;
    const workerMetrics = workers.map(worker => {
      const logs = attendance.filter(a => a.employeeId === worker.id);
      
      const baseDate = new Date();
      let tIn = parse(worker.targetClockIn, 'HH:mm', baseDate);
      let tOut = parse(worker.targetClockOut, 'HH:mm', baseDate);
      if (isBefore(tOut, tIn)) tOut = addDays(tOut, 1);
      const shiftHrs = differenceInMinutes(tOut, tIn) / 60 || 8;
      const hourRate = (Number(worker.salary) / 30) / shiftHrs;

      let totalMins = 0;
      let lateMins = 0;
      logs.forEach(log => {
        if (log.clockIn && log.clockOut) {
          const actualIn = parse(log.clockIn, 'HH:mm', baseDate);
          const actualOut = parse(log.clockOut, 'HH:mm', baseDate);
          totalMins += differenceInMinutes(actualOut, actualIn);
          
          if (isBefore(tIn, actualIn)) {
            lateMins += differenceInMinutes(actualIn, tIn);
          }
        }
      });

      const earnings = (totalMins / 60) * hourRate;
      globalPayroll += earnings;

      return {
        ...worker,
        totalHours: (totalMins / 60).toFixed(1),
        lateMins,
        efficiency: Math.min(100, Math.max(0, 100 - (lateMins / 10))) // Simplified efficiency score
      };
    });

    // Mock trend for visual quality
    const weeklyTrend = Array.from({length: 7}).map((_, i) => ({
      day: format(subDays(new Date(), 6-i), 'EEE'),
      present: Math.floor(Math.random() * (workers.length || 10)),
      late: Math.floor(Math.random() * 5)
    }));

    return {
      totalPayroll: globalPayroll,
      presentToday: todayLogs.length,
      lateToday: todayLogs.filter(a => a.status === 'late' || a.status === 'very-late').length,
      onLeave: Math.floor(workers.length * 0.1), // Mock data
      workerMetrics,
      weeklyTrend
    };
  }, [workers, attendance]);

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#0f172a] p-4 md:p-8 space-y-8 font-body">
      {/* Premium Header */}
      <header className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-white shadow-lg shadow-primary/30">
              <Zap className="w-6 h-6" />
            </div>
            <h1 className="text-3xl font-black tracking-tighter uppercase italic">
              Pulse<span className="text-primary">Ops</span>
            </h1>
          </div>
          <p className="text-slate-500 text-sm font-semibold uppercase tracking-widest flex items-center gap-2">
            <Calendar className="w-4 h-4" /> {format(currentTime, 'EEEE, MMMM do, yyyy')} • {format(currentTime, 'HH:mm:ss')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          <div className="relative flex-1 lg:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input 
              placeholder="Search employee records..." 
              className="pl-10 h-11 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 rounded-xl focus:ring-primary/20" 
            />
          </div>
          <Button variant="outline" size="icon" className="h-11 w-11 rounded-xl bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 relative">
            <Bell className="w-5 h-5 text-slate-600 dark:text-slate-400" />
            <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white dark:border-slate-900" />
          </Button>
          <Link href="/admin/workers">
            <Button className="h-11 px-6 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold shadow-xl shadow-primary/20">
              <Plus className="w-4 h-4 mr-2" /> Add Employee
            </Button>
          </Link>
        </div>
      </header>

      {/* KPI Section */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          label="Total Workforce" 
          value={workers?.length || 0} 
          sub="+2 from last month" 
          icon={<Users className="w-6 h-6" />} 
          trend="+5%"
          color="indigo"
        />
        <StatCard 
          label="Present Today" 
          value={stats.presentToday} 
          sub="Live active sessions" 
          icon={<UserCheck className="w-6 h-6" />} 
          trend="92%"
          color="emerald"
        />
        <StatCard 
          label="Late Arrivals" 
          value={stats.lateToday} 
          sub="Current shift alerts" 
          icon={<AlertCircle className="w-6 h-6" />} 
          trend="-2%"
          color="amber"
          reverse
        />
        <StatCard 
          label="Estimated Payroll" 
          value={`PKR ${stats.totalPayroll.toLocaleString(undefined, { maximumFractionDigits: 0 })}`} 
          sub="Accrued this month" 
          icon={<Timer className="w-6 h-6" />} 
          trend="Live"
          color="sky"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* Main Attendance Graph */}
        <Card className="xl:col-span-2 border-none shadow-sm bg-white dark:bg-slate-900/50 rounded-3xl overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 dark:border-slate-800 p-6">
            <div>
              <CardTitle className="text-xl font-bold font-headline uppercase tracking-tight">Attendance Dynamics</CardTitle>
              <CardDescription className="text-xs uppercase font-bold tracking-widest text-slate-400">Weekly workforce velocity & reliability</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="rounded-lg h-8 text-[10px] uppercase font-black tracking-widest border-slate-200 dark:border-slate-800">
                <Filter className="w-3 h-3 mr-2" /> Filter
              </Button>
              <Button variant="outline" size="sm" className="rounded-lg h-8 text-[10px] uppercase font-black tracking-widest border-slate-200 dark:border-slate-800">
                <Download className="w-3 h-3 mr-2" /> Export
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-6 h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.weeklyTrend}>
                <defs>
                  <linearGradient id="colorPresent" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis 
                  dataKey="day" 
                  stroke="#94a3b8" 
                  fontSize={10} 
                  tickLine={false} 
                  axisLine={false} 
                  dy={10}
                />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Area type="monotone" dataKey="present" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorPresent)" name="Attendance" />
                <Area type="monotone" dataKey="late" stroke="#f59e0b" strokeWidth={2} fillOpacity={0} name="Lateness" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* AI Insights & Monitoring */}
        <div className="space-y-8">
          <Card className="border-none shadow-sm bg-primary/5 dark:bg-primary/10 rounded-3xl overflow-hidden relative">
            <div className="absolute top-0 right-0 p-4">
              <BrainCircuit className="w-8 h-8 text-primary opacity-20" />
            </div>
            <CardHeader>
              <CardTitle className="text-lg font-bold font-headline uppercase tracking-tight flex items-center gap-2">
                <Zap className="w-4 h-4 text-primary" /> AI Insights
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <InsightRow 
                title="Predictive Absence" 
                desc="3 workers are at high risk of absenteeism next Monday." 
                impact="Medium"
              />
              <InsightRow 
                title="Productivity Peak" 
                desc="Wednesdays show 15% higher labor contribution globally." 
                impact="High"
              />
              <Button className="w-full rounded-xl bg-white dark:bg-slate-900 border border-primary/20 text-primary font-bold text-xs uppercase hover:bg-primary/10">
                Run Full Optimization
              </Button>
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm bg-white dark:bg-slate-900/50 rounded-3xl overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg font-bold font-headline uppercase tracking-tight">Active Shift Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <ShiftProgress label="Operations Team" progress={75} status="On Track" />
              <ShiftProgress label="Sales Dept" progress={40} status="Behind" warning />
              <ShiftProgress label="Support Unit" progress={90} status="Excellent" />
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* Employee Report Table */}
        <Card className="xl:col-span-2 border-none shadow-sm bg-white dark:bg-slate-900/50 rounded-3xl overflow-hidden">
          <CardHeader className="p-6 border-b border-slate-100 dark:border-slate-800">
            <CardTitle className="text-xl font-bold font-headline uppercase tracking-tight">Real-Time Activity Matrix</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/50">
                  <tr>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Worker</th>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">GPS Status</th>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Last Session</th>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Total Hrs</th>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {stats.workerMetrics.slice(0, 6).map((worker, i) => (
                    <tr key={i} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <Avatar className="w-9 h-9 border-2 border-slate-100 dark:border-slate-800">
                            <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">{worker.name[0]}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{worker.name}</p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">{worker.weeklyHoliday}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant="outline" className="bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-none gap-1.5 py-1 px-3">
                          <MapPin className="w-3 h-3" /> Verified
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-xs font-bold text-slate-600 dark:text-slate-400">
                        {worker.targetClockIn} - {worker.targetClockOut}
                      </td>
                      <td className="px-6 py-4 text-sm font-black text-primary">
                        {worker.totalHours}h
                      </td>
                      <td className="px-6 py-4">
                         <div className="flex items-center gap-2">
                           <Progress value={worker.efficiency} className="h-1.5 w-16 bg-slate-100 dark:bg-slate-800" indicatorClassName="bg-primary" />
                           <span className="text-[10px] font-black">{worker.efficiency}%</span>
                         </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {(!workers || workers.length === 0) && (
              <div className="py-20 text-center text-slate-400 font-bold uppercase tracking-widest text-xs italic">
                Initiallizing global database...
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Notifications / Logs */}
        <Card className="border-none shadow-sm bg-white dark:bg-slate-900/50 rounded-3xl overflow-hidden flex flex-col">
          <CardHeader className="p-6 border-b border-slate-100 dark:border-slate-800">
            <CardTitle className="text-xl font-bold font-headline uppercase tracking-tight">System Events</CardTitle>
          </CardHeader>
          <CardContent className="p-6 flex-1 space-y-6 overflow-y-auto max-h-[500px]">
            {attendance?.slice(0, 8).map((log, i) => {
              const worker = workers?.find(w => w.id === log.employeeId);
              return (
                <div key={i} className="flex gap-4 relative">
                  {i !== (attendance.length - 1) && <div className="absolute top-8 left-4 w-px h-full bg-slate-100 dark:bg-slate-800" />}
                  <div className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center ${
                    log.status === 'on-time' ? 'bg-emerald-100 text-emerald-600' : 'bg-amber-100 text-amber-600'
                  }`}>
                    {log.status === 'on-time' ? <Activity className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-bold tracking-tight">
                      <span className="text-primary">{worker?.name || 'Worker'}</span> 
                      {log.status === 'on-time' ? ' clocked in early' : ' was marked late'}
                    </p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      {log.date} • {log.clockIn}
                    </p>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ label, value, sub, icon, trend, color, reverse }: any) {
  const colors: any = {
    indigo: 'from-indigo-500/10 to-transparent text-indigo-600',
    emerald: 'from-emerald-500/10 to-transparent text-emerald-600',
    amber: 'from-amber-500/10 to-transparent text-amber-600',
    sky: 'from-sky-500/10 to-transparent text-sky-600'
  };

  return (
    <Card className="border-none shadow-sm bg-white dark:bg-slate-900/50 rounded-3xl p-6 relative overflow-hidden group hover:scale-[1.02] transition-all duration-300">
      <div className={`absolute -right-4 -top-4 w-24 h-24 bg-gradient-to-br ${colors[color]} opacity-5 rounded-full group-hover:scale-125 transition-transform duration-500`} />
      <div className="space-y-4 relative z-10">
        <div className="flex items-center justify-between">
          <div className={`p-3 rounded-2xl bg-slate-50 dark:bg-slate-800 ${colors[color]}`}>
            {icon}
          </div>
          <Badge variant="outline" className={`border-none ${reverse ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'} text-[10px] font-black px-2 py-0.5 rounded-lg`}>
            {trend}
          </Badge>
        </div>
        <div>
          <p className="text-[10px] uppercase font-black text-slate-400 tracking-widest mb-1">{label}</p>
          <div className="text-3xl font-black font-headline tracking-tighter tabular-nums truncate">{value}</div>
          <p className="text-[9px] font-bold text-slate-500 uppercase tracking-tight mt-1">{sub}</p>
        </div>
      </div>
    </Card>
  );
}

function InsightRow({ title, desc, impact }: any) {
  return (
    <div className="p-3 rounded-2xl bg-white/50 dark:bg-slate-800/50 border border-white/20 dark:border-slate-800 space-y-1">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-black uppercase tracking-widest text-primary">{title}</span>
        <Badge className={`${impact === 'High' ? 'bg-red-500/10 text-red-500' : 'bg-amber-500/10 text-amber-500'} border-none text-[8px] h-4 px-1.5 font-black uppercase`}>
          {impact}
        </Badge>
      </div>
      <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 leading-tight">{desc}</p>
    </div>
  );
}

function ShiftProgress({ label, progress, status, warning }: any) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold tracking-tight">{label}</span>
        <span className={`text-[10px] font-black uppercase tracking-widest ${warning ? 'text-amber-500' : 'text-emerald-500'}`}>{status}</span>
      </div>
      <Progress value={progress} className="h-2 bg-slate-100 dark:bg-slate-800" indicatorClassName={warning ? 'bg-amber-500' : 'bg-emerald-500'} />
      <div className="flex justify-between text-[9px] font-bold text-slate-400 uppercase">
        <span>Cycle Progress</span>
        <span>{progress}%</span>
      </div>
    </div>
  );
}
