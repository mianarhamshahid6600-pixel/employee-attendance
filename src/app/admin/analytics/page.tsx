'use client';

import { useCollection, useFirestore } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  TrendingUp, 
  BarChart3, 
  AlertTriangle, 
  Users, 
  Clock, 
  Award, 
  ArrowUpRight, 
  Zap,
  Target,
  DollarSign
} from 'lucide-react';
import { useMemo } from 'react';
import { 
  Bar, 
  BarChart, 
  CartesianGrid, 
  XAxis, 
  YAxis, 
  ResponsiveContainer, 
  Tooltip, 
  Cell,
  Legend,
  Area,
  AreaChart
} from 'recharts';
import { differenceInMinutes, parse, isBefore, addDays } from 'date-fns';

export default function AnalyticsPage() {
  const firestore = useFirestore();

  const attendanceQuery = useMemo(() => firestore ? query(collection(firestore, 'attendance'), orderBy('date', 'asc')) : null, [firestore]);
  const workersQuery = useMemo(() => firestore ? query(collection(firestore, 'employees'), orderBy('name', 'asc')) : null, [firestore]);

  const { data: attendance } = useCollection(attendanceQuery);
  const { data: workers } = useCollection(workersQuery);

  // Advanced Worker Performance Analytics
  const performanceData = useMemo(() => {
    if (!workers || !attendance) return [];

    return workers.map(worker => {
      const logs = attendance.filter(a => a.employeeId === worker.id);
      const totalDays = logs.length;
      const onTimeDays = logs.filter(a => a.status === 'on-time').length;
      const totalMins = logs.reduce((acc, curr) => acc + (Number(curr.workedMinutes) || 0), 0);
      
      // Efficiency Score (Punctuality %)
      const punctualityScore = totalDays > 0 ? (onTimeDays / totalDays) * 100 : 0;
      
      // Cost Efficiency (Worked Hours vs Salary)
      // High score means they work more relative to their base cost
      const dailyRate = Number(worker.salary) / 30;
      const totalHours = totalMins / 60;
      const valueProduced = totalHours * (dailyRate / 8); // Assuming 8h benchmark
      const profitabilityIndex = dailyRate > 0 ? (valueProduced / (dailyRate * (totalDays || 1))) * 100 : 0;

      return {
        id: worker.id,
        name: worker.name,
        salary: worker.salary,
        totalHours: totalHours.toFixed(1),
        efficiency: Math.round(punctualityScore),
        profitability: Math.round(profitabilityIndex),
        status: punctualityScore > 90 ? 'Elite' : punctualityScore > 75 ? 'Reliable' : 'Needs Review',
        avatar: worker.name[0]
      };
    }).sort((a, b) => b.profitability - a.profitability);
  }, [workers, attendance]);

  const stats = useMemo(() => {
    if (!performanceData.length) return { avgEfficiency: 0, totalHours: 0, topPerformer: 'N/A' };
    
    const avgEff = performanceData.reduce((acc, curr) => acc + curr.efficiency, 0) / performanceData.length;
    const totHrs = performanceData.reduce((acc, curr) => acc + Number(curr.totalHours), 0);
    const top = performanceData[0]?.name;

    return { 
      avgEfficiency: Math.round(avgEff), 
      totalHours: Math.round(totHrs), 
      topPerformer: top 
    };
  }, [performanceData]);

  const statusDistribution = useMemo(() => {
    if (!attendance) return [];
    const counts = attendance.reduce((acc: any, curr) => {
      acc[curr.status] = (acc[curr.status] || 0) + 1;
      return acc;
    }, {});
    return Object.entries(counts).map(([name, value]) => ({ 
      name: name.split('-').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' '), 
      value 
    }));
  }, [attendance]);

  return (
    <div className="p-4 md:p-8 space-y-8 font-body">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black font-headline uppercase tracking-tighter italic">
            Intelligence <span className="text-primary">Center</span>
          </h1>
          <p className="text-muted-foreground text-sm font-medium">Deep-dive into workforce profitability and efficiency metrics.</p>
        </div>
        <div className="bg-secondary/30 px-4 py-2 rounded-xl border border-white/5 flex items-center gap-4">
          <div className="text-right">
            <p className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Global Punctuality</p>
            <p className="text-xl font-bold font-headline text-accent">{stats.avgEfficiency}%</p>
          </div>
          <div className="h-8 w-px bg-white/10" />
          <div className="text-right">
            <p className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Top Asset</p>
            <p className="text-xl font-bold font-headline text-primary truncate max-w-[120px]">{stats.topPerformer}</p>
          </div>
        </div>
      </header>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard 
          label="Workforce Capacity" 
          value={workers?.length || 0} 
          sub="Active headcount" 
          icon={<Users className="w-4 h-4 text-primary" />} 
        />
        <MetricCard 
          label="Total Labor Hours" 
          value={stats.totalHours} 
          sub="Hours logged this month" 
          icon={<Clock className="w-4 h-4 text-accent" />} 
        />
        <MetricCard 
          label="Efficiency Score" 
          value={`${stats.avgEfficiency}%`} 
          sub="On-time performance" 
          icon={<Target className="w-4 h-4 text-green-500" />} 
        />
        <MetricCard 
          label="Monthly Payroll" 
          value={`PKR ${(workers?.reduce((acc, w) => acc + (Number(w.salary) || 0), 0) || 0).toLocaleString()}`} 
          sub="Contracted total" 
          icon={<DollarSign className="w-4 h-4 text-orange-500" />} 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Performance Scatter / Bar Chart */}
        <Card className="lg:col-span-2 glass-card border-white/5 overflow-hidden">
          <CardHeader>
            <CardTitle className="text-lg font-bold flex items-center gap-2 uppercase tracking-tight">
              <Zap className="w-5 h-5 text-yellow-500" /> Efficiency vs Labor Matrix
            </CardTitle>
            <CardDescription className="text-xs uppercase font-bold tracking-widest">Comparative worker productivity mapping</CardDescription>
          </CardHeader>
          <CardContent className="h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={performanceData}>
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
                  cursor={{fill: 'rgba(255,255,255,0.03)'}}
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #ffffff10', borderRadius: '12px' }}
                />
                <Bar dataKey="profitability" name="Profitability %" radius={[4, 4, 0, 0]}>
                  {performanceData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.profitability > 80 ? '#6366f1' : '#f59e0b'} />
                  ))}
                </Bar>
                <Bar dataKey="efficiency" name="Efficiency %" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Status Mix */}
        <Card className="glass-card border-white/5">
          <CardHeader>
            <CardTitle className="text-lg font-bold flex items-center gap-2 uppercase tracking-tight">
              <AlertTriangle className="w-5 h-5 text-accent" /> Attendance Mix
            </CardTitle>
          </CardHeader>
          <CardContent className="h-[350px]">
             <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusDistribution} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" horizontal={false} />
                <XAxis type="number" hide />
                <YAxis 
                  dataKey="name" 
                  type="category" 
                  stroke="#888888" 
                  fontSize={10} 
                  tickLine={false} 
                  axisLine={false}
                  width={100}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #ffffff10', borderRadius: '12px' }}
                />
                <Bar dataKey="value" fill="hsl(var(--accent))" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Worker Performance Table */}
      <Card className="glass-card border-white/5 overflow-hidden">
        <CardHeader className="bg-secondary/20 p-6 border-b border-white/5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-xl font-bold uppercase tracking-tight flex items-center gap-2">
                <Award className="w-6 h-6 text-primary" /> Performance Matrix
              </CardTitle>
              <CardDescription className="text-xs uppercase font-bold text-muted-foreground tracking-widest mt-1">Detailed worker profitability tracking</CardDescription>
            </div>
            <Badge variant="outline" className="w-fit bg-primary/5 border-primary/20 text-primary uppercase font-black tracking-widest px-3 py-1">
              Top Performance: {stats.topPerformer}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-secondary/10">
              <TableRow className="border-white/5 hover:bg-transparent">
                <TableHead className="text-[10px] uppercase font-black tracking-widest py-4">Employee</TableHead>
                <TableHead className="text-[10px] uppercase font-black tracking-widest text-center">Efficiency Score</TableHead>
                <TableHead className="text-[10px] uppercase font-black tracking-widest text-center">Labor Contribution</TableHead>
                <TableHead className="text-[10px] uppercase font-black tracking-widest text-center">Profitability Index</TableHead>
                <TableHead className="text-[10px] uppercase font-black tracking-widest text-right pr-6">Valuation</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {performanceData.map((worker) => (
                <TableRow key={worker.id} className="border-white/5 hover:bg-white/[0.02] transition-colors">
                  <TableCell className="py-4">
                    <div className="flex items-center gap-3">
                      <Avatar className="w-9 h-9 border border-primary/20 bg-secondary/30">
                        <AvatarFallback className="text-xs font-bold text-primary">{worker.avatar}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-bold tracking-tight">{worker.name}</p>
                        <p className="text-[9px] text-muted-foreground font-bold uppercase tracking-widest">{worker.status}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-xs font-bold font-headline">{worker.efficiency}%</span>
                      <Progress value={worker.efficiency} className="h-1 w-20 bg-white/5" indicatorClassName={worker.efficiency > 80 ? 'bg-green-500' : 'bg-orange-500'} />
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex flex-col items-center">
                      <span className="text-sm font-bold font-headline">{worker.totalHours}h</span>
                      <span className="text-[9px] text-muted-foreground uppercase font-bold tracking-tighter">Total Logged</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col items-center gap-1">
                      <div className="flex items-center gap-1">
                        <span className="text-sm font-black font-headline text-primary">{worker.profitability}%</span>
                        {worker.profitability > 95 && <ArrowUpRight className="w-3 h-3 text-green-500" />}
                      </div>
                      <span className="text-[9px] text-muted-foreground uppercase font-bold tracking-widest">Cost Efficiency</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right pr-6">
                    <Badge className={
                      worker.status === 'Elite' ? 'bg-green-500/10 text-green-500 border-none' : 
                      worker.status === 'Reliable' ? 'bg-blue-500/10 text-blue-500 border-none' : 
                      'bg-orange-500/10 text-orange-500 border-none'
                    }>
                      {worker.status.toUpperCase()}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {performanceData.length === 0 && (
            <div className="py-20 text-center text-muted-foreground font-medium italic">
              No worker data available for analysis.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function MetricCard({ label, value, sub, icon }: { label: string, value: string | number, sub: string, icon: React.ReactNode }) {
  return (
    <Card className="glass-card border-white/5 p-5 relative overflow-hidden group hover:border-primary/30 transition-all">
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
