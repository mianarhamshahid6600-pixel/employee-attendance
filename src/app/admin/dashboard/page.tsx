
'use client';

import { useAuth, useCollection, useFirestore } from '@/firebase';
import { collection, query, orderBy, limit } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LayoutDashboard, Users, FileText, Settings, LogOut, Plus, TrendingUp, AlertCircle, Clock } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { format } from 'date-fns';

export default function AdminDashboard() {
  const { auth } = useAuth();
  const router = useRouter();
  const firestore = useFirestore();

  const workersQuery = useMemo(() => firestore ? query(collection(firestore, 'employees'), orderBy('createdAt', 'desc')) : null, [firestore]);
  const attendanceQuery = useMemo(() => firestore ? query(collection(firestore, 'attendance'), orderBy('date', 'desc'), limit(10)) : null, [firestore]);

  const { data: workers } = useCollection(workersQuery);
  const { data: attendance } = useCollection(attendanceQuery);

  const totalPayroll = workers?.reduce((acc, w) => acc + (w.salary || 0), 0) || 0;

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className="w-64 border-r border-white/5 hidden lg:flex flex-col bg-card/20 backdrop-blur-xl">
        <div className="p-6">
          <div className="flex items-center gap-2 mb-8">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center font-headline font-bold text-white">F</div>
            <span className="text-xl font-bold font-headline tracking-tight">FlowAdmin</span>
          </div>
          <nav className="space-y-1">
            <NavItem icon={<LayoutDashboard className="w-4 h-4" />} label="Dashboard" active />
            <Link href="/admin/workers"><NavItem icon={<Users className="w-4 h-4" />} label="Employees" /></Link>
            <NavItem icon={<FileText className="w-4 h-4" />} label="Payroll Logs" />
            <NavItem icon={<Settings className="w-4 h-4" />} label="Settings" />
          </nav>
        </div>
        <div className="mt-auto p-6 border-t border-white/5">
          <Button 
            variant="ghost" 
            className="w-full justify-start text-muted-foreground hover:text-destructive hover:bg-destructive/10"
            onClick={() => { auth?.signOut(); router.push('/'); }}
          >
            <LogOut className="w-4 h-4 mr-2" /> Sign Out
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-8 space-y-8">
        <header className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold font-headline">Operations Center</h1>
            <p className="text-muted-foreground">Real-time enterprise overview.</p>
          </div>
          <Link href="/admin/workers">
            <Button className="rounded-full shadow-lg shadow-primary/20">
              <Plus className="w-4 h-4 mr-2" /> Add Employee
            </Button>
          </Link>
        </header>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Staff" value={workers?.length || 0} icon={<Users className="text-primary" />} />
          <StatCard label="Active Payroll" value={`$${totalPayroll.toLocaleString()}`} icon={<TrendingUp className="text-green-500" />} />
          <StatCard label="Today's Attendance" value={attendance?.filter(a => a.date === format(new Date(), 'yyyy-MM-dd')).length || 0} icon={<Clock className="text-accent" />} />
          <StatCard label="Pending Penalties" value="0" icon={<AlertCircle className="text-destructive" />} />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          {/* Recent Logs */}
          <Card className="xl:col-span-2 glass-card">
            <CardHeader>
              <CardTitle className="text-lg font-headline">Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {attendance?.map(log => {
                  const worker = workers?.find(w => w.id === log.employeeId);
                  return (
                    <div key={log.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 border border-white/5">
                      <div className="flex items-center gap-3">
                        <Avatar className="w-8 h-8 border border-primary/20">
                          <AvatarFallback className="text-[10px]">{worker?.name?.[0]}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-semibold">{worker?.name || 'Unknown Worker'}</p>
                          <p className="text-[10px] text-muted-foreground">{log.date} at {log.clockIn}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                          log.status === 'late' ? 'bg-orange-500/10 text-orange-500' : 'bg-green-500/10 text-green-500'
                        }`}>
                          {log.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Quick Info */}
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="text-lg font-headline">Workforce Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-muted-foreground">Punctuality Rate</span>
                  <span className="font-bold">88%</span>
                </div>
                <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                  <div className="h-full bg-primary w-[88%] transition-all" />
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-muted-foreground">Budget Utilization</span>
                  <span className="font-bold">92%</span>
                </div>
                <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                  <div className="h-full bg-accent w-[92%] transition-all" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}

function NavItem({ icon, label, active = false }: { icon: React.ReactNode, label: string, active?: boolean }) {
  return (
    <div className={`flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer transition-all ${
      active ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-white/[0.03] hover:text-foreground'
    }`}>
      {icon}
      <span className="text-sm font-medium">{label}</span>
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
