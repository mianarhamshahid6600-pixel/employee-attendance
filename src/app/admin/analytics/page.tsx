'use client';

import { useCollection, useFirestore } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LayoutDashboard, Users, FileText, ArrowLeft, BarChart3, TrendingUp, Clock, AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';

export default function AnalyticsPage() {
  const firestore = useFirestore();

  const workersQuery = useMemo(() => firestore ? query(collection(firestore, 'employees')) : null, [firestore]);
  const attendanceQuery = useMemo(() => firestore ? query(collection(firestore, 'attendance'), orderBy('date', 'asc')) : null, [firestore]);

  const { data: workers } = useCollection(workersQuery);
  const { data: attendance } = useCollection(attendanceQuery);

  // Process data for charts
  const attendanceTrends = useMemo(() => {
    if (!attendance) return [];
    const grouped = attendance.reduce((acc: any, curr) => {
      acc[curr.date] = (acc[curr.date] || 0) + 1;
      return acc;
    }, {});
    return Object.entries(grouped).map(([date, count]) => ({ date, count })).slice(-7);
  }, [attendance]);

  const statusDistribution = useMemo(() => {
    if (!attendance) return [];
    const counts = attendance.reduce((acc: any, curr) => {
      acc[curr.status] = (acc[curr.status] || 0) + 1;
      return acc;
    }, {});
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [attendance]);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="p-8 flex items-center justify-between border-b border-white/5">
        <div className="flex items-center gap-4">
          <Link href="/admin/dashboard">
            <Button variant="ghost" size="icon"><ArrowLeft className="w-5 h-5" /></Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold font-headline">Workforce Analytics</h1>
            <p className="text-muted-foreground">Deeper insights into team performance.</p>
          </div>
        </div>
      </header>

      <main className="p-8 space-y-8 max-w-7xl mx-auto w-full">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Attendance Trends */}
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="text-lg font-headline flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" /> Daily Clock-ins (Last 7 Days)
              </CardTitle>
            </CardHeader>
            <CardContent className="h-[300px] pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={attendanceTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                  <XAxis 
                    dataKey="date" 
                    stroke="#888888" 
                    fontSize={10} 
                    tickLine={false} 
                    axisLine={false}
                    tickFormatter={(val) => val.split('-').slice(1).join('/')}
                  />
                  <YAxis stroke="#888888" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#131b2e', border: '1px solid #ffffff10', borderRadius: '8px' }}
                    itemStyle={{ color: '#6366f1' }}
                  />
                  <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Status Breakdown */}
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="text-lg font-headline flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-accent" /> Attendance Status Mix
              </CardTitle>
            </CardHeader>
            <CardContent className="h-[300px] pt-4">
               <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusDistribution} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" horizontal={false} />
                  <XAxis type="number" stroke="#888888" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    stroke="#888888" 
                    fontSize={10} 
                    tickLine={false} 
                    axisLine={false}
                    width={80}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#131b2e', border: '1px solid #ffffff10', borderRadius: '8px' }}
                  />
                  <Bar dataKey="value" fill="hsl(var(--accent))" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="glass-card border-white/5">
            <CardHeader className="pb-2">
              <p className="text-xs text-muted-foreground uppercase font-bold">Avg. Workday</p>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-headline">7.8h</div>
              <p className="text-[10px] text-green-500 mt-1 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" /> +0.2h from last month
              </p>
            </CardContent>
          </Card>
          
          <Card className="glass-card border-white/5">
            <CardHeader className="pb-2">
              <p className="text-xs text-muted-foreground uppercase font-bold">Late Frequency</p>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-headline text-orange-500">12%</div>
              <p className="text-[10px] text-muted-foreground mt-1 italic">
                Highest on Monday mornings
              </p>
            </CardContent>
          </Card>

          <Card className="glass-card border-white/5">
            <CardHeader className="pb-2">
              <p className="text-xs text-muted-foreground uppercase font-bold">Payroll Efficiency</p>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-headline text-accent">96.4%</div>
              <p className="text-[10px] text-primary mt-1">
                Optimized against budget
              </p>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
