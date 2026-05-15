"use client"

import { Card } from "@/components/ui/card";
import { usePayrollStore } from "@/app/lib/payroll-store";
import { Clock, TrendingUp, AlertCircle, Wallet } from "lucide-react";

export function StatsGrid() {
  const { calculateSalary, records } = usePayrollStore();
  const salary = calculateSalary();
  
  const stats = [
    {
      label: "Real-time Pay",
      value: `PKR ${salary.total.toLocaleString(undefined, { maximumFractionDigits: 0 })}`,
      icon: <Wallet className="w-5 h-5 text-accent" />,
      sub: "Current month projection",
    },
    {
      label: "Total Worked",
      value: `${(records.reduce((acc, r) => acc + r.workedMinutes, 0) / 60).toFixed(1)}h`,
      icon: <Clock className="w-5 h-5 text-primary" />,
      sub: "Active sessions recorded",
    },
    {
      label: "Overtime Bonus",
      value: `+PKR ${salary.overtime.toLocaleString()}`,
      icon: <TrendingUp className="w-5 h-5 text-green-400" />,
      sub: "Efficiency incentives",
    },
    {
      label: "Deductions",
      value: `-PKR ${salary.deductions.toLocaleString()}`,
      icon: <AlertCircle className="w-5 h-5 text-destructive" />,
      sub: "Late attendance penalties",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat, i) => (
        <Card key={i} className="p-4 glass-card bg-secondary/50 border-white/5 flex flex-col gap-2 transition-all hover:translate-y-[-2px]">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground font-medium">{stat.label}</span>
            <div className="p-2 rounded-lg bg-background/50 border border-white/5">
              {stat.icon}
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold tracking-tight font-headline">{stat.value}</div>
            <p className="text-xs text-muted-foreground mt-1">{stat.sub}</p>
          </div>
        </Card>
      ))}
    </div>
  );
}
