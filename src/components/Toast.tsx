'use client';

import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { useEffect } from 'react';
import { cx } from '@/lib/client';

export type ToastState = { type: 'success' | 'error'; message: string } | null;

export function Toast({ toast, onClose }: { toast: ToastState; onClose: () => void }) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onClose, toast.type === 'error' ? 6000 : 4200);
    return () => window.clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;

  return (
    <div className={cx('toast', toast.type)} role={toast.type === 'error' ? 'alert' : 'status'}>
      {toast.type === 'success' ? <CheckCircle2 size={19} /> : <AlertCircle size={19} />}
      <span>{toast.message}</span>
      <button type="button" aria-label="Dismiss message" onClick={onClose}>
        <X size={16} />
      </button>
    </div>
  );
}
