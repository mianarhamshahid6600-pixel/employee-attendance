'use client';

import { useAuth } from '@/firebase';
import { useRouter, usePathname } from 'next/navigation';
import { LayoutDashboard, Users, BarChart3, FileText, Settings, LogOut, Menu } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { useState } from 'react';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { auth } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Don't show sidebar on login page
  if (pathname === '/admin/login') {
    return <>{children}</>;
  }

  const NavItem = ({ icon, label, href }: { icon: React.ReactNode, label: string, href: string }) => {
    const active = pathname === href;
    return (
      <Link href={href} onClick={() => setOpen(false)}>
        <div className={`flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer transition-all ${
          active ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-white/[0.03] hover:text-foreground'
        }`}>
          {icon}
          <span className="text-sm font-medium">{label}</span>
        </div>
      </Link>
    );
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-6">
        <Link href="/admin/dashboard" className="flex items-center gap-2 mb-8">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center font-headline font-bold text-white shadow-lg shadow-primary/20">F</div>
          <span className="text-xl font-bold font-headline tracking-tight">FlowAdmin</span>
        </Link>
        <nav className="space-y-1">
          <NavItem icon={<LayoutDashboard className="w-4 h-4" />} label="Dashboard" href="/admin/dashboard" />
          <NavItem icon={<Users className="w-4 h-4" />} label="Employees" href="/admin/workers" />
          <NavItem icon={<BarChart3 className="w-4 h-4" />} label="Analytics" href="/admin/analytics" />
          <NavItem icon={<FileText className="w-4 h-4" />} label="Payroll Logs" href="/admin/payroll" />
          <NavItem icon={<Settings className="w-4 h-4" />} label="Settings" href="/admin/settings" />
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
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex flex-col lg:flex-row">
      {/* Mobile Top Nav */}
      <header className="lg:hidden flex items-center justify-between p-4 border-b border-white/5 bg-card/20 backdrop-blur-xl sticky top-0 z-50">
        <Link href="/admin/dashboard" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center font-headline font-bold text-white">F</div>
          <span className="text-lg font-bold font-headline tracking-tight">FlowAdmin</span>
        </Link>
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
      </header>

      {/* Persistent Desktop Sidebar */}
      <aside className="w-64 border-r border-white/5 hidden lg:flex flex-col bg-card/20 backdrop-blur-xl shrink-0 h-screen sticky top-0">
        <SidebarContent />
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0">
        <div className="max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}