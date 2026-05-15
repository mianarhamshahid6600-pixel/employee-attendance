
import Link from 'next/link';
import { ShieldCheck, Users } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-background">
      <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-2 gap-8">
        <Link 
          href="/admin/login" 
          className="group relative h-80 glass-card rounded-3xl p-8 flex flex-col items-center justify-center gap-6 hover:border-primary transition-all hover:scale-[1.02] cursor-pointer overflow-hidden"
        >
          <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
            <ShieldCheck className="w-10 h-10" />
          </div>
          <div className="text-center">
            <h2 className="text-3xl font-bold font-headline mb-2">Admin Portal</h2>
            <p className="text-muted-foreground">Manage employees, salaries, and schedules.</p>
          </div>
        </Link>

        <Link 
          href="/worker/portal" 
          className="group relative h-80 glass-card rounded-3xl p-8 flex flex-col items-center justify-center gap-6 hover:border-accent transition-all hover:scale-[1.02] cursor-pointer overflow-hidden"
        >
          <div className="absolute inset-0 bg-accent/5 opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className="w-20 h-20 rounded-2xl bg-accent/10 flex items-center justify-center text-accent group-hover:scale-110 transition-transform">
            <Users className="w-10 h-10" />
          </div>
          <div className="text-center">
            <h2 className="text-3xl font-bold font-headline mb-2">Worker Portal</h2>
            <p className="text-muted-foreground">Quick clock-in and attendance tracking.</p>
          </div>
        </Link>
      </div>
    </div>
  );
}
