'use server';
/**
 * @fileOverview An AI agent that analyzes monthly attendance patterns and suggests work schedule adjustments.
 *
 * - optimizeAttendancePatterns - A function that handles the attendance pattern optimization process.
 * - AttendancePatternOptimizerInput - The input type for the optimizeAttendancePatterns function.
 * - AttendancePatternOptimizerOutput - The return type for the optimizeAttendancePatterns function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const EmployeeAttendanceSummarySchema = z.object({
  employeeId: z.string().describe('Unique identifier for the employee.'),
  employeeName: z.string().describe('The name of the employee.'),
  totalLateMinutes: z.number().int().min(0).describe('Total minutes the employee was late for the month.'),
  totalOvertimeHours: z.number().min(0).describe('Total hours of overtime worked by the employee for the month.'),
  totalAbsentDays: z.number().int().min(0).describe('Total days the employee was absent for the month.'),
  totalEarlyDepartureMinutes: z.number().int().min(0).describe('Total minutes the employee departed early for the month.'),
  totalWorkedHours: z.number().min(0).describe('Total regular hours worked by the employee for the month.'),
});

const AttendancePatternOptimizerInputSchema = z.object({
  month: z.string().describe('The month and year for which attendance data is provided (e.g., "January 2024").'),
  attendanceData: z.array(EmployeeAttendanceSummarySchema).describe('An array of summarized attendance data for each employee.'),
});
export type AttendancePatternOptimizerInput = z.infer<typeof AttendancePatternOptimizerInputSchema>;

const SuggestionSchema = z.object({
  category: z.string().describe('The category of the suggestion (e.g., "Schedule Adjustment", "Policy Review", "Employee Support").'),
  description: z.string().describe('A detailed description of the suggested adjustment or action.'),
  impact: z.enum(['High', 'Medium', 'Low']).describe('The expected impact level of implementing the suggestion.'),
});

const AttendancePatternOptimizerOutputSchema = z.object({
  overallAnalysis: z.string().describe('A summary of the identified attendance patterns and their potential impact.'),
  suggestions: z.array(SuggestionSchema).describe('A list of actionable suggestions for optimizing work schedules and improving productivity.'),
});
export type AttendancePatternOptimizerOutput = z.infer<typeof AttendancePatternOptimizerOutputSchema>;

export async function optimizeAttendancePatterns(input: AttendancePatternOptimizerInput): Promise<AttendancePatternOptimizerOutput> {
  return attendancePatternOptimizerFlow(input);
}

const prompt = ai.definePrompt({
  name: 'attendancePatternOptimizerPrompt',
  input: { schema: AttendancePatternOptimizerInputSchema },
  output: { schema: AttendancePatternOptimizerOutputSchema },
  prompt: `You are an AI-powered work schedule optimization consultant. Your task is to analyze monthly employee attendance data and provide actionable suggestions to improve overall team productivity and efficiency.

Analyze the following attendance data for the month of {{{month}}}:

{{#each attendanceData}}
Employee ID: {{{employeeId}}}
Employee Name: {{{employeeName}}}
Total Late Minutes: {{{totalLateMinutes}}}
Total Overtime Hours: {{{totalOvertimeHours}}}
Total Absent Days: {{{totalAbsentDays}}}
Total Early Departure Minutes: {{{totalEarlyDepartureMinutes}}}
Total Worked Hours: {{{totalWorkedHours}}}
---
{{/each}}

Based on this data, identify significant patterns (e.g., frequent late arrivals, excessive overtime, high absenteeism, specific employees or groups exhibiting certain behaviors). Then, provide a concise overall analysis and a list of specific, actionable suggestions for optimizing work schedules, improving employee punctuality, reducing unnecessary overtime, and addressing absenteeism. Each suggestion should include a category, a detailed description, and an estimated impact level (High, Medium, Low).`,
});

const attendancePatternOptimizerFlow = ai.defineFlow(
  {
    name: 'attendancePatternOptimizerFlow',
    inputSchema: AttendancePatternOptimizerInputSchema,
    outputSchema: AttendancePatternOptimizerOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
