import { AlertCircle, LoaderCircle, RefreshCw, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cx } from '@/lib/client';

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  children?: ReactNode;
}) {
  return (
    <header className="page-head">
      <div className="page-head-copy">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {subtitle ? <p className="page-sub">{subtitle}</p> : null}
      </div>
      {children ? <div className="page-head-actions">{children}</div> : null}
    </header>
  );
}

export function PageLoader({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="page-loader" role="status">
      <LoaderCircle size={26} className="spin" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorPanel({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="error-panel" role="alert">
      <span className="error-panel-icon">
        <AlertCircle size={22} />
      </span>
      <div>
        <strong>We could not load this page</strong>
        <p>{message}</p>
      </div>
      <button type="button" className="btn btn-soft" onClick={onRetry}>
        <RefreshCw size={16} /> Try again
      </button>
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  text,
  children,
  tone = 'blue',
}: {
  icon: LucideIcon;
  title: string;
  text: string;
  children?: ReactNode;
  tone?: 'blue' | 'red' | 'green' | 'amber';
}) {
  return (
    <div className="empty-state">
      <span className={cx('empty-icon', `tone-${tone}`)}>
        <Icon size={24} />
      </span>
      <h3>{title}</h3>
      <p>{text}</p>
      {children}
    </div>
  );
}

export function Badge({
  tone = 'neutral',
  children,
  dot = false,
}: {
  tone?: string;
  children: ReactNode;
  dot?: boolean;
}) {
  return (
    <span className={cx('badge', `badge-${tone}`)}>
      {dot ? <span className="badge-dot" aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

const ATTENDANCE_LABELS: Record<string, { label: string; tone: string }> = {
  working: { label: 'Working', tone: 'working' },
  on_break: { label: 'On break', tone: 'break' },
  completed: { label: 'Completed', tone: 'completed' },
  on_leave: { label: 'On leave', tone: 'leave' },
  absent: { label: 'Absent', tone: 'absent' },
  not_in: { label: 'Not in yet', tone: 'notin' },
};

export function AttendanceStatusBadge({ status }: { status: string }) {
  const item = ATTENDANCE_LABELS[status] || { label: status, tone: 'neutral' };
  return (
    <Badge tone={item.tone} dot>
      {item.label}
    </Badge>
  );
}

const LEAVE_LABELS: Record<string, { label: string; tone: string }> = {
  pending: { label: 'Pending', tone: 'pending' },
  approved: { label: 'Approved', tone: 'approved' },
  rejected: { label: 'Rejected', tone: 'rejected' },
};

export function LeaveStatusBadge({ status }: { status: string }) {
  const item = LEAVE_LABELS[status] || { label: status, tone: 'neutral' };
  return (
    <Badge tone={item.tone} dot>
      {item.label}
    </Badge>
  );
}
