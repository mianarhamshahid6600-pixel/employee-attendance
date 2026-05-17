import Link from 'next/link';
import { ShieldCheck, Users, ArrowRight, Activity } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-background relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/10 blur-[120px] rounded-full -translate-y-1/2 translate-x-1/2 pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-accent/10 blur-[120px] rounded-full translate-y-1/2 -translate-x-1/2 pointer-events-none" />

      <div className="max-w-4xl w-full space-y-12 relative z-10">
        <div className="text-center space-y-4">
          <div className="flex items-center justify-center gap-3 mb-2">
            <Activity className="w-12 h-12 text-primary" />
            <h1 className="text-6xl font-black font-headline tracking-tighter uppercase leading-none italic">
              Attend-<span className="text-primary">Flow</span>
            </h1>
          </div>
          <p className="text-muted-foreground text-lg font-medium tracking-tight">The ultimate workforce automation engine.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <Link 
            href="/admin/login" 
            className="group relative h-[400px] glass-card rounded-3xl p-10 flex flex-col items-center justify-center gap-8 hover:border-primary/50 transition-all hover:scale-[1.02] cursor-pointer overflow-hidden border-2 border-white/5"
          >
            <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="w-24 h-24 rounded-2xl bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 group-hover:rotate-3 transition-all duration-500">
              <ShieldCheck className="w-12 h-12" />
            </div>
            <div className="text-center space-y-2">
              <h2 className="text-4xl font-black font-headline uppercase tracking-tighter">Admin Portal</h2>
              <p className="text-muted-foreground font-medium">Manage employees, salaries, and schedules.</p>
            </div>
            <div className="flex items-center gap-2 text-primary font-bold text-sm uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity translate-y-4 group-hover:translate-y-0 duration-300">
              Enter Dashboard <ArrowRight className="w-4 h-4" />
            </div>
          </Link>

          <Link 
            href="/worker/login" 
            className="group relative h-[400px] glass-card rounded-3xl p-10 flex flex-col items-center justify-center gap-8 hover:border-accent/50 transition-all hover:scale-[1.02] cursor-pointer overflow-hidden border-2 border-white/5"
          >
            <div className="absolute inset-0 bg-accent/5 opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="w-24 h-24 rounded-2xl bg-accent/10 flex items-center justify-center text-accent group-hover:scale-110 group-hover:-rotate-3 transition-all duration-500">
              <Users className="w-12 h-12" />
            </div>
            <div className="text-center space-y-2">
              <h2 className="text-4xl font-black font-headline uppercase tracking-tighter text-accent">Worker Portal</h2>
              <p className="text-muted-foreground font-medium">Quick clock-in and attendance tracking.</p>
            </div>
             <div className="flex items-center gap-2 text-accent font-bold text-sm uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity translate-y-4 group-hover:translate-y-0 duration-300">
              Clock My Shift <ArrowRight className="w-4 h-4" />
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
