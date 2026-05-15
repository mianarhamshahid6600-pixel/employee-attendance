
"use client"

import { usePayrollStore, type AttendanceTag } from "@/app/lib/payroll-store";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

const tagColors: Record<AttendanceTag, string> = {
  'On-Time': 'bg-green-500/10 text-green-500',
  'Late': 'bg-orange-500/10 text-orange-500',
  'Overtime': 'bg-blue-500/10 text-blue-500',
  'Early Departure': 'bg-yellow-500/10 text-yellow-500',
  'Absent': 'bg-red-500/10 text-red-500',
};

export function AttendanceTable() {
  const { records } = usePayrollStore();

  return (
    <div className="rounded-xl border border-white/5 bg-card/30 overflow-hidden">
      <Table>
        <TableHeader className="bg-secondary/50">
          <TableRow className="hover:bg-transparent border-white/5">
            <TableHead className="font-headline font-semibold text-xs uppercase tracking-wider">Date</TableHead>
            <TableHead className="font-headline font-semibold text-xs uppercase tracking-wider">Status</TableHead>
            <TableHead className="font-headline font-semibold text-xs uppercase tracking-wider">In</TableHead>
            <TableHead className="font-headline font-semibold text-xs uppercase tracking-wider">Out</TableHead>
            <TableHead className="font-headline font-semibold text-xs uppercase tracking-wider text-right">Duration</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {records.slice().reverse().map((record) => (
            <TableRow key={record.id} className="border-white/5 hover:bg-white/[0.02] transition-colors">
              <TableCell className="font-medium text-muted-foreground">{format(new Date(record.date), 'MMM dd, yyyy')}</TableCell>
              <TableCell>
                <Badge className={`${tagColors[record.tag]} border-none shadow-none text-[10px] font-bold`}>
                  {record.tag}
                </Badge>
              </TableCell>
              <TableCell className="font-mono text-sm">{record.clockIn || '--:--'}</TableCell>
              <TableCell className="font-mono text-sm">{record.clockOut || '--:--'}</TableCell>
              <TableCell className="text-right font-mono text-sm text-accent">
                {Math.floor(record.workedMinutes / 60)}h {record.workedMinutes % 60}m
              </TableCell>
            </TableRow>
          ))}
          {records.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} className="h-24 text-center text-muted-foreground italic">
                No attendance logs found for this period.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
