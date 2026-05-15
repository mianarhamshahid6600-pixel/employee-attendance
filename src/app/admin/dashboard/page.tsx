'use client';

import { useCollection, useFirestore } from '@/firebase';
import { collection, query, orderBy, limit } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Users, Plus, AlertCircle, Clock, BarChart3, TrendingUp, Wallet } from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { format, parse } from 'date-fns';

export default function AdminDashboard() {
  const firestore = useFirestore();

  const workersQuery = useMemo(() => firestore ? query(collection(firestore, 'employees'), orderBy('createdAt', 'desc')) : null, [firestore]);
  const attendanceQuery = useMemo(() => firestore ? query(collection(firestore, 'attendance'), orderBy('date', 'desc'), limit(15)) : null, [firestore]);

  const { data: workers } = useCollection(workersQuery);
  const { data: attendance } = useCollection(attendanceQuery);

  const totalPayroll = workers?.reduce((acc, w) => acc + (w.salary || 0), 0) || 0;
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const todayAttendance = attendance?.filter(a => a.date === todayStr).length || 0;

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

  return (
    <div className="p-8 space-y-8">
      <header className="flex justify-between items-center text-left">
        <div>
          <h1 className="text-3xl font-bold font-headline uppercase italic tracking-tighter">Operations <span className="text-primary">Center</span></h1>
          <p className="text-muted-foreground text-sm font-medium">Real-time enterprise overview.</p>
        </div>
        <div className="flex gap-3">
          <Link href="/admin/analytics">
            <Button variant="outline" className="rounded-full">
              <BarChart3 className="w-4 h-4 mr-2" /> View Analytics
            </Button>
          </Link>
          <Link href="/admin/workers">
            <Button className="rounded-full shadow-lg shadow-primary/20 bg-primary hover:bg-primary/90">
              <Plus className="w-4 h-4 mr-2" /> Add Employee
            </Button>
          </Link>
        </div>
      </header>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Staff" value={workers?.length || 0} icon={<Users className="text-primary" />} />
        <StatCard label="Active Payroll" value={`PKR ${totalPayroll.toLocaleString()}`} icon={<Wallet className="text-green-500" />} />
        <StatCard label="Today's Attendance" value={todayAttendance} icon={<Clock className="text-accent" />} />
        <StatCard label="Late Alerts" value={attendance?.filter(a => a.status === 'late' || a.status === 'very-late').length || 0} icon={<AlertCircle className="text-destructive" />} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* Recent Logs */}
        <Card className="xl:col-span-2 glass-card">
          <CardHeader>
            <CardTitle className="text-lg font-headline">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {!attendance || attendance.length === 0 ? (
                <div className="py-8 text-center text-muted-foreground italic">No clocking activity recorded.</div>
              ) : (
                attendance.map(log => {
                  const worker = workers?.find(w => w.id === log.employeeId);
                  return (
                    <div key={log.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 border border-white/5">
                      <div className="flex items-center gap-3">
                        <Avatar className="w-8 h-8 border border-primary/20">
                          <AvatarFallback className="text-[10px]">{worker?.name?.[0]}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-semibold">{worker?.name || 'Unknown Worker'}</p>
                          <p className="text-[10px] text-muted-foreground">{log.date} at {formatToAMPM(log.clockIn)}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${getStatusStyle(log.status)}`}>
                          {log.status.replace('-', ' ')}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>

        {/* Efficiency Metrics */}
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="text-lg font-headline">Efficiency Metrics</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <div className="flex justify-between text-xs mb-1">
                <span className="text-muted-foreground">Punctuality Rate</span>
                <span className="font-bold">85%</span>
              </div>
              <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                <div className="h-full bg-primary w-[85%] transition-all" />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-xs mb-1">
                <span className="text-muted-foreground">Budget Allocation</span>
                <span className="font-bold">92%</span>
              </div>
              <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                <div className="h-full bg-accent w-[92%] transition-all" />
              </div>
            </div>
            <Link href="/admin/analytics">
              <Button variant="ghost" className="w-full text-xs text-accent mt-4">
                Full Analytics Report
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ label, value, icon }: { label: string, value: string | number, icon: React.ReactNode }) {
  return (
    <Card className="p-4 glass-card border-white/5">
      <div className="flex justify-between items-start mb-2">
        <span className="text-xs text-muted-foreground font-medium">{label}</span>
        <div className="p-1.5 rounded-lg bg-background/50 border border-white/5">{icon}</div>
      </div>
      <div className="text-2xl font-bold font-headline">{value}</div>
    </Card>
  );
}
