'use client';

import { useAuth, useFirestore } from '@/firebase';
import { useRouter, usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  Users, 
  BarChart3, 
  LogOut, 
  Menu, 
  Trash2, 
  AlertTriangle, 
  Loader2, 
  Activity, 
  Database,
  PlusCircle
} from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { useState } from 'react';
import { ThemeToggle } from '@/components/ThemeToggle';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { collection, getDocs, writeBatch, doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { format, subDays, addMinutes, parse } from 'date-fns';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { auth } = useAuth();
  const firestore = useFirestore();
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [showResetDialog, setShowResetDialog] = useState(false);

  if (pathname === '/admin/login') {
    return <>{children}</>;
  }

  const handleResetData = async () => {
    if (!firestore) return;
    setResetting(true);

    try {
      const batch = writeBatch(firestore);
      
      const employeesSnap = await getDocs(collection(firestore, 'employees'));
      employeesSnap.forEach((d) => batch.delete(d.ref));

      const attendanceSnap = await getDocs(collection(firestore, 'attendance'));
      attendanceSnap.forEach((d) => batch.delete(d.ref));

      await batch.commit();
      
      toast({
        title: "Database Reset Successful",
        description: "All employee and attendance records have been purged.",
      });
      setShowResetDialog(false);
      router.refresh();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Reset Failed",
        description: error.message || "An error occurred while clearing the database.",
      });
    } finally {
      setResetting(false);
    }
  };

  const handleAddSampleData = async () => {
    if (!firestore) return;
    setSeeding(true);

    try {
      const batch = writeBatch(firestore);
      
      const sampleEmployees = [
        { 
          id: 'worker-1', 
          name: 'Ahmed Hassan', 
          email: 'ahmed@attendflow.com', 
          password: 'password123', 
          salary: 55000, 
          targetClockIn: '09:00', 
          targetClockOut: '17:00', 
          weeklyHoliday: 'Sunday', 
          createdAt: new Date().toISOString() 
        },
        { 
          id: 'worker-2', 
          name: 'Sara Khan', 
          email: 'sara@attendflow.com', 
          password: 'password123', 
          salary: 82000, 
          targetClockIn: '10:00', 
          targetClockOut: '18:00', 
          weeklyHoliday: 'Saturday', 
          createdAt: new Date().toISOString() 
        },
        { 
          id: 'worker-3', 
          name: 'Zain Malik', 
          email: 'zain@attendflow.com', 
          password: 'password123', 
          salary: 42000, 
          targetClockIn: '08:00', 
          targetClockOut: '16:00', 
          weeklyHoliday: 'Sunday', 
          createdAt: new Date().toISOString() 
        },
        { 
          id: 'worker-4', 
          name: 'Fatima Ali', 
          email: 'fatima@attendflow.com', 
          password: 'password123', 
          salary: 68000, 
          targetClockIn: '11:00', 
          targetClockOut: '19:00', 
          weeklyHoliday: 'Friday', 
          createdAt: new Date().toISOString() 
        },
        { 
          id: 'worker-5', 
          name: 'Umer Sheikh', 
          email: 'umer@attendflow.com', 
          password: 'password123', 
          salary: 48000, 
          targetClockIn: '09:30', 
          targetClockOut: '17:30', 
          weeklyHoliday: 'Sunday', 
          createdAt: new Date().toISOString() 
        }
      ];

      sampleEmployees.forEach(emp => {
        const empRef = doc(firestore, 'employees', emp.id);
        batch.set(empRef, emp);

        // Seed 10 days of attendance
        for (let i = 0; i < 10; i++) {
          const date = subDays(new Date(), i);
          const dateStr = format(date, 'yyyy-MM-dd');
          const attId = `seed-${emp.id}-${dateStr}`;
          const attRef = doc(firestore, 'attendance', attId);
          
          const statuses = ['on-time', 'on-time', 'on-time', 'late', 'very-late', 'early-departure', 'overtime'];
          const status = statuses[Math.floor(Math.random() * statuses.length)];
          
          let clockIn = emp.targetClockIn;
          let clockOut = emp.targetClockOut;
          let workedMinutes = 480;

          const baseDate = new Date();
          const targetInTime = parse(emp.targetClockIn, 'HH:mm', baseDate);
          const targetOutTime = parse(emp.targetClockOut, 'HH:mm', baseDate);

          if (status === 'late') {
            clockIn = format(addMinutes(targetInTime, 15 + Math.floor(Math.random() * 30)), 'HH:mm');
            workedMinutes -= 30;
          } else if (status === 'very-late') {
            clockIn = format(addMinutes(targetInTime, 65 + Math.floor(Math.random() * 60)), 'HH:mm');
            workedMinutes -= 90;
          } else if (status === 'early-departure') {
            clockOut = format(addMinutes(targetOutTime, -(20 + Math.floor(Math.random() * 40))), 'HH:mm');
            workedMinutes -= 40;
          } else if (status === 'overtime') {
            clockOut = format(addMinutes(targetOutTime, 60 + Math.floor(Math.random() * 120)), 'HH:mm');
            workedMinutes += 90;
          }

          batch.set(attRef, {
            id: attId,
            employeeId: emp.id,
            date: dateStr,
            clockIn: clockIn,
            clockOut: clockOut,
            status: status,
            workedMinutes: workedMinutes,
            isEvent: status === 'overtime'
          });
        }
      });

      await batch.commit();
      toast({
        title: "High-Fidelity Sample Data Injected",
        description: "A diverse workforce profile has been successfully seeded across multiple shifts.",
      });
      router.refresh();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Seeding Failed",
        description: error.message || "An error occurred during data generation.",
      });
    } finally {
      setSeeding(false);
    }
  };

  const NavItem = ({ icon, label, href }: { icon: React.ReactNode, label: string, href: string }) => {
    const active = pathname === href;
    return (
      <Link href={href} onClick={() => setOpen(false)}>
        <div className={`flex items-center gap-3 px-4 py-2.5 rounded-lg cursor-pointer transition-all ${
          active ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-white/[0.03] hover:text-foreground'
        }`}>
          {icon}
          <span className="text-sm font-semibold">{label}</span>
        </div>
      </Link>
    );
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-card/30 backdrop-blur-xl font-body">
      <div className="p-6">
        <Link href="/admin/dashboard" className="flex items-center gap-2 mb-8 group">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center font-bold text-white shadow-lg shadow-primary/20 group-hover:scale-105 transition-transform">
            <Activity className="w-5 h-5" />
          </div>
          <span className="text-xl font-black tracking-tighter uppercase italic">Attend-<span className="text-primary">Flow</span></span>
        </Link>
        <nav className="space-y-1">
          <NavItem icon={<LayoutDashboard className="w-4 h-4" />} label="Dashboard" href="/admin/dashboard" />
          <NavItem icon={<Users className="w-4 h-4" />} label="Employees" href="/admin/workers" />
          <NavItem icon={<BarChart3 className="w-4 h-4" />} label="Analytics" href="/admin/analytics" />
        </nav>
      </div>

      <div className="mt-auto p-6 space-y-4 border-t border-white/5">
        <div className="flex items-center justify-between px-2">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Appearance</span>
          <ThemeToggle />
        </div>

        <Button 
          variant="ghost" 
          disabled={seeding || resetting}
          className="w-full justify-start text-muted-foreground hover:text-primary hover:bg-primary/10 font-semibold"
          onClick={handleAddSampleData}
        >
          {seeding ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Database className="w-4 h-4 mr-2" />}
          Add Sample Data
        </Button>

        <AlertDialog open={showResetDialog} onOpenChange={setShowResetDialog}>
          <AlertDialogTrigger asChild>
            <Button 
              variant="ghost" 
              className="w-full justify-start text-muted-foreground hover:text-destructive hover:bg-destructive/10 font-semibold"
            >
              <Trash2 className="w-4 h-4 mr-2" /> Reset Database
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent className="glass-card">
            <AlertDialogHeader>
              <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center text-destructive mb-4">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <AlertDialogTitle className="font-headline uppercase tracking-tighter">System Data Purge</AlertDialogTitle>
              <AlertDialogDescription className="text-sm">
                This action is irreversible. It will permanently delete **all** employees and attendance logs from the database.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="rounded-lg text-sm" disabled={resetting}>Cancel</AlertDialogCancel>
              <AlertDialogAction 
                onClick={(e) => { e.preventDefault(); handleResetData(); }}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-lg text-sm"
                disabled={resetting}
              >
                {resetting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Trash2 className="w-4 h-4 mr-2" />}
                Purge All Data
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <Button 
          variant="ghost" 
          className="w-full justify-start text-muted-foreground hover:text-destructive hover:bg-destructive/10 font-semibold"
          onClick={() => { auth?.signOut(); router.push('/'); }}
        >
          <LogOut className="w-4 h-4 mr-2" /> Sign Out
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex flex-col lg:flex-row font-body">
      <header className="lg:hidden flex items-center justify-between p-4 border-b border-white/5 bg-card/20 backdrop-blur-xl sticky top-0 z-50">
        <Link href="/admin/dashboard" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center font-bold text-white shadow-lg shadow-primary/20">
            <Activity className="w-4 h-4" />
          </div>
          <span className="text-lg font-black tracking-tighter uppercase italic">Attend-<span className="text-primary">Flow</span></span>
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="w-6 h-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-64 border-r border-white/5 bg-card">
              <SidebarContent />
            </SheetContent>
          </Sheet>
        </div>
      </header>

      <aside className="w-64 border-r border-white/5 hidden lg:flex flex-col bg-card/20 backdrop-blur-xl shrink-0 h-screen sticky top-0">
        <SidebarContent />
      </aside>

      <main className="flex-1 min-w-0">
        <div className="max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
