import Link from 'next/link';
import { ShieldCheck, Users, ArrowRight, Activity, Sparkles, Zap, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-background relative overflow-hidden font-body">
      {/* Dynamic Background Effects */}
      <div className="absolute top-[-10%] right-[-10%] w-[600px] h-[600px] bg-primary/5 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[-10%] left-[-10%] w-[600px] h-[600px] bg-accent/5 blur-[120px] rounded-full pointer-events-none" />
      
      <div className="max-w-6xl w-full space-y-16 relative z-10">
        <header className="text-center space-y-6 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-black uppercase tracking-widest mb-4">
            <Sparkles className="w-3.5 h-3.5" /> Next-Gen Workforce Intelligence
          </div>
          
          <div className="flex items-center justify-center gap-4 mb-2">
            <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center text-white shadow-2xl shadow-primary/30 rotate-3">
              <Activity className="w-10 h-10" />
            </div>
            <h1 className="text-7xl font-black font-headline tracking-tighter uppercase leading-none">
              EM <span className="text-primary">Flow</span>
            </h1>
          </div>
          
          <p className="text-muted-foreground text-xl font-medium tracking-tight leading-relaxed">
            A high-precision workforce orchestration engine. Seamlessly manage attendance, payroll intelligence, and employee productivity in a single, unified command center.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <Link 
            href="/admin/login" 
            className="group relative h-[420px] glass-card rounded-[2.5rem] p-12 flex flex-col items-start justify-end gap-6 hover:border-primary/50 transition-all hover:scale-[1.01] cursor-pointer overflow-hidden border-2 border-white/5"
          >
            <div className="absolute top-12 right-12 w-20 h-20 rounded-3xl bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform duration-500">
              <Shield className="w-10 h-10" />
            </div>
            <div className="space-y-3">
              <h2 className="text-4xl font-black font-headline uppercase tracking-tighter">Admin Control</h2>
              <p className="text-muted-foreground font-medium text-lg leading-snug">
                Access executive analytics, payroll automation, and workforce configuration.
              </p>
            </div>
            <Button className="rounded-xl h-12 px-6 bg-primary hover:bg-primary/90 text-white font-bold uppercase tracking-widest text-xs">
              Go to Dashboard <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>

          <Link 
            href="/worker/login" 
            className="group relative h-[420px] glass-card rounded-[2.5rem] p-12 flex flex-col items-start justify-end gap-6 hover:border-accent/50 transition-all hover:scale-[1.01] cursor-pointer overflow-hidden border-2 border-white/5"
          >
            <div className="absolute top-12 right-12 w-20 h-20 rounded-3xl bg-accent/10 flex items-center justify-center text-accent group-hover:scale-110 transition-transform duration-500">
              <Users className="w-10 h-10" />
            </div>
            <div className="space-y-3">
              <h2 className="text-4xl font-black font-headline uppercase tracking-tighter">Worker Portal</h2>
              <p className="text-muted-foreground font-medium text-lg leading-snug">
                Personal shift tracking, real-time clock-in, and attendance history.
              </p>
            </div>
            <Button variant="secondary" className="rounded-xl h-12 px-6 bg-accent hover:bg-accent/90 text-accent-foreground font-bold uppercase tracking-widest text-xs">
              Clock My Shift <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
        </div>

        <footer className="text-center pt-8">
          <div className="flex items-center justify-center gap-8 grayscale opacity-40">
            <span className="text-sm font-black uppercase tracking-[0.3em]">Precision</span>
            <span className="text-sm font-black uppercase tracking-[0.3em]">Integrity</span>
            <span className="text-sm font-black uppercase tracking-[0.3em]">Flow</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
