import { countWeekdaysForLeave } from '@/lib/dates';
import { DEFAULT_WORK_DAYS } from '@/lib/work';

export const LEAVE_TYPES = ['Annual', 'Sick', 'Casual', 'Personal', 'Other'] as const;
export type LeaveType = (typeof LEAVE_TYPES)[number];

export type LeaveDbRow = {
  id: number;
  leave_type: string;
  start_date: string;
  end_date: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  admin_note: string;
  created_at: string | Date;
  reviewed_at: string | Date | null;
  employee_id?: number;
  employee_name?: string;
  employee_email?: string;
  job_title?: string;
  paid?: boolean;
};

export type LeaveRequest = {
  id: number;
  leaveType: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote: string;
  createdAt: string;
  reviewedAt: string | null;
  workingDays: number;
  employeeId?: number;
  employeeName?: string;
  employeeEmail?: string;
  jobTitle?: string;
  paid?: boolean;
};

export function mapLeaveRow(row: LeaveDbRow, workDays: number[] = DEFAULT_WORK_DAYS): LeaveRequest {
  return {
    id: row.id,
    leaveType: row.leave_type,
    startDate: row.start_date,
    endDate: row.end_date,
    reason: row.reason,
    status: row.status,
    adminNote: row.admin_note || '',
    paid: Boolean(row.paid),
    createdAt: new Date(row.created_at).toISOString(),
    reviewedAt: row.reviewed_at ? new Date(row.reviewed_at).toISOString() : null,
    workingDays: countWeekdaysForLeave(row.start_date, row.end_date, workDays),
    ...(row.employee_id !== undefined
      ? {
          employeeId: row.employee_id,
          employeeName: row.employee_name,
          employeeEmail: row.employee_email,
          jobTitle: row.job_title,
        }
      : {}),
  };
}

export function isLeaveType(value: unknown): value is LeaveType {
  return typeof value === 'string' && (LEAVE_TYPES as readonly string[]).includes(value);
}
