
"use client"

import { useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles, BrainCircuit, CheckCircle2, AlertCircle } from "lucide-react";
import { optimizeAttendancePatterns, type AttendancePatternOptimizerOutput } from "@/ai/flows/attendance-pattern-optimizer";
import { usePayrollStore } from "@/app/lib/payroll-store";
import { Badge } from "@/components/ui/badge";

export function AIInsightsSection() {
  const [loading, setLoading] = useState(false);
  const [insights, setInsights] = useState<AttendancePatternOptimizerOutput | null>(null);
  const { records, currentEmployee } = usePayrollStore();

  const runAnalysis = async () => {
    setLoading(true);
    try {
      // Mock summarizing records for the AI
      const summary = {
        employeeId: currentEmployee.id,
        employeeName: currentEmployee.name,
        totalLateMinutes: records.filter(r => r.tag === 'Late').length * 15, // Simplified
        totalOvertimeHours: records.filter(r => r.tag === 'Overtime').length * 2,
        totalAbsentDays: records.filter(r => r.tag === 'Absent').length,
        totalEarlyDepartureMinutes: records.filter(r => r.tag === 'Early Departure').length * 30,
        totalWorkedHours: (records.reduce((acc, r) => acc + r.workedMinutes, 0) / 60),
      };

      const result = await optimizeAttendancePatterns({
        month: "May 2024",
        attendanceData: [summary]
      });
      setInsights(result);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="glass-card h-full border-primary/10">
      <CardHeader className="flex flex-row items-center justify-between">
        <div className="flex items-center gap-2">
          <BrainCircuit className="w-5 h-5 text-accent" />
          <CardTitle className="text-lg font-headline">Trend Optimizer</CardTitle>
        </div>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={runAnalysis}
          disabled={loading}
          className="bg-accent/10 border-accent/20 text-accent hover:bg-accent hover:text-white"
        >
          {loading ? "Analyzing..." : (
            <>
              <Sparkles className="w-4 h-4 mr-2" />
              Generate Insights
            </>
          )}
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {!insights ? (
          <div className="py-12 flex flex-col items-center justify-center text-center gap-3">
            <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center text-muted-foreground">
              <Sparkles className="w-6 h-6" />
            </div>
            <p className="text-sm text-muted-foreground max-w-[200px]">
              Click generate to analyze your attendance patterns for this month.
            </p>
          </div>
        ) : (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
            <div className="bg-background/50 p-4 rounded-lg border border-white/5 text-sm leading-relaxed text-muted-foreground italic">
              "{insights.overallAnalysis}"
            </div>
            
            <div className="grid gap-3">
              {insights.suggestions.map((s, i) => (
                <div key={i} className="group p-4 rounded-xl bg-secondary/30 border border-white/5 hover:border-accent/30 transition-all">
                  <div className="flex items-start justify-between mb-2">
                    <Badge variant="secondary" className="bg-primary/20 text-primary border-none text-[10px] uppercase">
                      {s.category}
                    </Badge>
                    <Badge className={
                      s.impact === 'High' ? 'bg-green-500/10 text-green-500 border-none' : 
                      s.impact === 'Medium' ? 'bg-yellow-500/10 text-yellow-500 border-none' : 
                      'bg-blue-500/10 text-blue-500 border-none'
                    }>
                      {s.impact} Impact
                    </Badge>
                  </div>
                  <p className="text-sm font-medium text-foreground leading-tight">{s.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
