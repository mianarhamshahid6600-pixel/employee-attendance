
import { StatsGrid } from "@/components/payroll/StatsGrid";
import { ClockingCard } from "@/components/payroll/ClockingCard";
import { AIInsightsSection } from "@/components/payroll/AIInsightsSection";
import { AttendanceTable } from "@/components/payroll/AttendanceTable";
import { Bell, Search, LayoutDashboard, History, Settings, LogOut, ChevronRight } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

export default function Dashboard() {
  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 border-r border-white/5 hidden lg:flex flex-col bg-card/20 backdrop-blur-xl">
        <div className="p-6">
          <div className="flex items-center gap-2 mb-8">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center font-headline font-bold text-white shadow-lg shadow-primary/20">
              F
            </div>
            <span className="text-xl font-bold font-headline tracking-tight">FlowPayroll</span>
          </div>
          
          <nav className="space-y-1">
            <SidebarItem icon={<LayoutDashboard className="w-4 h-4" />} label="Dashboard" active />
            <SidebarItem icon={<History className="w-4 h-4" />} label="Logs & Salary" />
            <SidebarItem icon={<Settings className="w-4 h-4" />} label="Preferences" />
          </nav>
        </div>
        
        <div className="mt-auto p-6 border-t border-white/5">
          <div className="flex items-center gap-3 mb-4">
            <Avatar className="w-10 h-10 border border-primary/20">
              <AvatarImage src="https://picsum.photos/seed/emp1/100/100" />
              <AvatarFallback>AR</AvatarFallback>
            </Avatar>
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-semibold truncate">Alex Rivera</span>
              <span className="text-xs text-muted-foreground truncate">Senior Engineer</span>
            </div>
          </div>
          <Button variant="ghost" className="w-full justify-start text-muted-foreground hover:text-destructive hover:bg-destructive/10">
            <LogOut className="w-4 h-4 mr-2" />
            Sign Out
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto scroll-smooth">
        <header className="h-16 border-b border-white/5 flex items-center justify-between px-8 sticky top-0 bg-background/80 backdrop-blur-md z-50">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>FlowPayroll</span>
            <ChevronRight className="w-3 h-3" />
            <span className="text-foreground font-medium">Employee Dashboard</span>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="relative group hidden sm:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input 
                type="text" 
                placeholder="Search transactions..." 
                className="bg-secondary/50 border border-white/5 rounded-full pl-10 pr-4 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary w-64 transition-all"
              />
            </div>
            <Button variant="ghost" size="icon" className="relative text-muted-foreground hover:text-accent transition-colors">
              <Bell className="w-5 h-5" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-accent rounded-full border-2 border-background" />
            </Button>
          </div>
        </header>

        <div className="p-8 max-w-7xl mx-auto space-y-8">
          <section className="space-y-1">
            <h1 className="text-4xl font-bold font-headline tracking-tight">Welcome back, Alex.</h1>
            <p className="text-muted-foreground">Your attendance and payroll engine is synchronized and active.</p>
          </section>

          <StatsGrid />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 xl:col-span-4">
              <ClockingCard />
            </div>
            <div className="lg:col-span-7 xl:col-span-8">
              <AIInsightsSection />
            </div>
          </div>

          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold font-headline">Recent Activity Ledger</h3>
              <Button variant="link" className="text-accent hover:text-accent/80 text-xs">Download Statements</Button>
            </div>
            <AttendanceTable />
          </section>
        </div>
      </main>
    </div>
  );
}

function SidebarItem({ icon, label, active = false }: { icon: React.ReactNode, label: string, active?: boolean }) {
  return (
    <div className={`flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-all ${
      active ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-white/[0.03] hover:text-foreground'
    }`}>
      {icon}
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}
