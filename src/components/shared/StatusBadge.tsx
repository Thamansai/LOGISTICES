import { AlertTriangle, CheckCircle2, Clock, Truck, XCircle } from 'lucide-react';
import { cn } from '../../lib/utils';

type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

const STATUS_MAP: Record<string, { tone: StatusTone; Icon: typeof CheckCircle2 }> = {
  Completed: { tone: 'success', Icon: CheckCircle2 },
  Verified: { tone: 'success', Icon: CheckCircle2 },
  Delivered: { tone: 'success', Icon: CheckCircle2 },
  'In Stock': { tone: 'success', Icon: CheckCircle2 },
  'In Warranty': { tone: 'success', Icon: CheckCircle2 },
  'In Transit': { tone: 'info', Icon: Truck },
  'Out for Delivery': { tone: 'info', Icon: Truck },
  'Pending Load': { tone: 'warning', Icon: Clock },
  'Pending Dispatch': { tone: 'warning', Icon: Clock },
  'Low Stock': { tone: 'warning', Icon: AlertTriangle },
  'Expiring Soon': { tone: 'warning', Icon: AlertTriangle },
  'Out of Stock': { tone: 'danger', Icon: XCircle },
  Expired: { tone: 'danger', Icon: XCircle },
  Sale: { tone: 'info', Icon: CheckCircle2 },
  Purchase: { tone: 'success', Icon: CheckCircle2 },
  Return: { tone: 'warning', Icon: AlertTriangle },
  Damage: { tone: 'danger', Icon: XCircle },
  Adjustment: { tone: 'neutral', Icon: Clock },
};

const TONE_CLASSES: Record<StatusTone, string> = {
  success: 'text-[#16A34A] dark:text-emerald-400',
  warning: 'text-[#D97706] dark:text-amber-400',
  danger: 'text-[#DC2626] dark:text-rose-400',
  info: 'text-[#2563EB] dark:text-blue-400',
  neutral: 'text-[#64748B] dark:text-slate-400',
};

export function StatusBadge({ label }: { label: string }) {
  const cfg = STATUS_MAP[label] ?? { tone: 'neutral' as StatusTone, Icon: Clock };
  const Icon = cfg.Icon;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap',
        TONE_CLASSES[cfg.tone],
      )}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
