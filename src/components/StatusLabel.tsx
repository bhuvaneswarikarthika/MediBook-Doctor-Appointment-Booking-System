import { Clock, CheckCircle2, FileCheck2, XCircle } from 'lucide-react';
import type { AppointmentStatus } from '../types';

export function StatusLabel({ status }: { status: AppointmentStatus | string }) {
  const normalized = status.toUpperCase();

  if (normalized === 'CONFIRMED') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 text-teal-700 shrink-0" aria-hidden="true" />
        Confirmed
      </span>
    );
  }
  if (normalized === 'COMPLETED') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-800 whitespace-nowrap">
        <FileCheck2 className="w-3.5 h-3.5 text-sky-700 shrink-0" aria-hidden="true" />
        Completed
      </span>
    );
  }
  if (normalized === 'CANCELLED') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 whitespace-nowrap">
        <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" aria-hidden="true" />
        Cancelled
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 whitespace-nowrap">
      <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
      Pending
    </span>
  );
}
