
import { create } from 'zustand';
import { format, isBefore, isAfter, setHours, setMinutes, differenceInMinutes, startOfMonth } from 'date-fns';

export type AttendanceTag = 'On-Time' | 'Late' | 'Overtime' | 'Early Departure' | 'Absent';

export interface AttendanceRecord {
  id: string;
  date: string;
  clockIn: string | null;
  clockOut: string | null;
  tag: AttendanceTag;
  workedMinutes: number;
}

export interface SalaryRule {
  hourlyRate: number;
  overtimeMultiplier: number;
  latePenalty: number; // Flat fee or deduction per minute? Let's do per occurrence for simplicity
  absentPenalty: number;
}

interface PayrollState {
  currentEmployee: {
    id: string;
    name: string;
    role: string;
    baseSalary: number;
  };
  rules: SalaryRule;
  records: AttendanceRecord[];
  isClockedIn: boolean;
  clockInTime: Date | null;
  
  // Actions
  clockIn: () => void;
  clockOut: () => void;
  calculateSalary: () => {
    base: number;
    overtime: number;
    deductions: number;
    total: number;
  };
}

export const usePayrollStore = create<PayrollState>((set, get) => ({
  currentEmployee: {
    id: 'EMP-001',
    name: 'Alex Rivera',
    role: 'Senior Software Engineer',
    baseSalary: 4500,
  },
  rules: {
    hourlyRate: 35,
    overtimeMultiplier: 1.5,
    latePenalty: 15,
    absentPenalty: 100,
  },
  records: [
    { id: '1', date: '2024-05-01', clockIn: '09:00', clockOut: '17:00', tag: 'On-Time', workedMinutes: 480 },
    { id: '2', date: '2024-05-02', clockIn: '09:15', clockOut: '17:00', tag: 'Late', workedMinutes: 465 },
    { id: '3', date: '2024-05-03', clockIn: '08:45', clockOut: '18:30', tag: 'Overtime', workedMinutes: 585 },
  ],
  isClockedIn: false,
  clockInTime: null,

  clockIn: () => {
    set({ isClockedIn: true, clockInTime: new Date() });
  },

  clockOut: () => {
    const { clockInTime, records } = get();
    if (!clockInTime) return;

    const now = new Date();
    const shiftStart = setMinutes(setHours(new Date(), 9), 0);
    const shiftEnd = setMinutes(setHours(new Date(), 17), 0);

    let tag: AttendanceTag = 'On-Time';
    if (isAfter(clockInTime, shiftStart)) tag = 'Late';
    if (isAfter(now, shiftEnd)) tag = 'Overtime';
    if (isBefore(now, shiftEnd)) tag = 'Early Departure';

    const workedMinutes = differenceInMinutes(now, clockInTime);

    const newRecord: AttendanceRecord = {
      id: Math.random().toString(36).substr(2, 9),
      date: format(now, 'yyyy-MM-dd'),
      clockIn: format(clockInTime, 'HH:mm'),
      clockOut: format(now, 'HH:mm'),
      tag,
      workedMinutes,
    };

    set({
      isClockedIn: false,
      clockInTime: null,
      records: [...records, newRecord],
    });
  },

  calculateSalary: () => {
    const { records, rules, currentEmployee } = get();
    let overtimePay = 0;
    let deductions = 0;

    records.forEach(r => {
      if (r.tag === 'Overtime') {
        const extraMinutes = Math.max(0, r.workedMinutes - 480);
        overtimePay += (extraMinutes / 60) * (rules.hourlyRate * rules.overtimeMultiplier);
      }
      if (r.tag === 'Late') deductions += rules.latePenalty;
      if (r.tag === 'Absent') deductions += rules.absentPenalty;
    });

    return {
      base: currentEmployee.baseSalary,
      overtime: overtimePay,
      deductions,
      total: currentEmployee.baseSalary + overtimePay - deductions,
    };
  },
}));
