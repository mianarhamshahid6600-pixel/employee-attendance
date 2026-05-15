
"use client"

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { usePayrollStore } from "@/app/lib/payroll-store";
import { Power, MapPin, Loader2 } from "lucide-react";
import { format } from "date-fns";

export function ClockingCard() {
  const { isClockedIn, clockIn, clockOut, clockInTime } = usePayrollStore();
  const [currentTime, setCurrentTime] = useState<Date | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleAction = async () => {
    setLoading(true);
    // Simulate location verification
    await new Promise(r => setTimeout(r, 1000));
    if (isClockedIn) clockOut();
    else clockIn();
    setLoading(false);
  };

  if (!currentTime) return null;

  return (
    <Card className="glass-card overflow-hidden border-primary/20 bg-gradient-to-br from-card to-secondary/30">
      <div className="p-8 flex flex-col items-center text-center gap-6">
        <div className="flex flex-col gap-1">
          <h2 className="text-4xl font-bold font-headline tracking-tighter tabular-nums">
            {format(currentTime, 'HH:mm:ss')}
          </h2>
          <p className="text-sm text-muted-foreground font-medium uppercase tracking-widest">
            {format(currentTime, 'EEEE, MMMM do')}
          </p>
        </div>

        <div className="relative group">
          <div className={`absolute inset-0 blur-2xl rounded-full transition-all duration-500 opacity-20 ${isClockedIn ? 'bg-destructive scale-110' : 'bg-accent scale-110'}`} />
          <Button 
            onClick={handleAction}
            disabled={loading}
            className={`relative w-48 h-48 rounded-full flex flex-col gap-3 transition-all duration-300 shadow-2xl border-4 ${
              isClockedIn 
                ? 'bg-background hover:bg-destructive/10 border-destructive text-destructive' 
                : 'bg-background hover:bg-accent/10 border-accent text-accent'
            }`}
          >
            {loading ? (
              <Loader2 className="w-12 h-12 animate-spin" />
            ) : (
              <>
                <Power className="w-12 h-12" />
                <span className="font-headline font-bold text-lg">
                  {isClockedIn ? 'Clock Out' : 'Clock In'}
                </span>
              </>
            )}
          </Button>
        </div>

        <div className="flex items-center gap-2 px-4 py-2 bg-background/40 rounded-full border border-white/5">
          <MapPin className="w-4 h-4 text-accent" />
          <span className="text-xs text-muted-foreground font-medium">Headquarters - Block A (Verified)</span>
        </div>

        {isClockedIn && clockInTime && (
          <div className="flex flex-col gap-1 pt-4 border-t border-white/5 w-full">
            <span className="text-xs text-muted-foreground uppercase font-semibold">Active Session Started</span>
            <span className="text-lg font-bold text-primary font-headline">
              {format(clockInTime, 'HH:mm')}
            </span>
          </div>
        )}
      </div>
    </Card>
  );
}
