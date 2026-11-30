import {
  AlertTriangle,
  Boxes,
  RotateCcw,
  ShoppingBag,
  TrendingUp,
  Truck,
} from 'lucide-react';
import { useState } from 'react';
import { useLogistics } from '../../context/LogisticsContext';
import { formatINR } from '../../lib/formatters/currency';
import { cn } from '../../lib/utils';
import type { ActivityEvent } from '../../types/logistics';

const EVENT_ICONS: Record<
  ActivityEvent['type'],
  { Icon: typeof TrendingUp; colorClass: string; bgClass: string }
> = {
  sale: {
    Icon: TrendingUp,
    colorClass: 'text-[#2563EB]',
    bgClass: 'bg-[#EFF6FF] dark:bg-blue-950/50',
  },
  purchase: {
    Icon: ShoppingBag,
    colorClass: 'text-[#16A34A]',
    bgClass: 'bg-emerald-50 dark:bg-emerald-950/50',
  },
  return: {
    Icon: RotateCcw,
    colorClass: 'text-[#D97706]',
    bgClass: 'bg-amber-50 dark:bg-amber-950/50',
  },
  damage: {
    Icon: AlertTriangle,
    colorClass: 'text-[#DC2626]',
    bgClass: 'bg-red-50 dark:bg-red-950/50',
  },
  vehicle: {
    Icon: Truck,
    colorClass: 'text-[#172554] dark:text-blue-300',
    bgClass: 'bg-slate-100 dark:bg-slate-800',
  },
  adjustment: {
    Icon: Boxes,
    colorClass: 'text-[#64748B]',
    bgClass: 'bg-slate-100 dark:bg-slate-800',
  },
};

export function ActivityTimeline() {
  const { activities, transactions, setSelectedTransaction } = useLogistics();
  const [filterType, setFilterType] = useState<'all' | 'sale' | 'purchase' | 'other'>('all');

  const visibleActivities = activities.filter((a) => {
    if (filterType === 'all') return true;
    if (filterType === 'sale') return a.type === 'sale';
    if (filterType === 'purchase') return a.type === 'purchase';
    return a.type !== 'sale' && a.type !== 'purchase';
  });

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col flex-1">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-[16px] font-semibold text-[#111827] dark:text-slate-100">
            Recent Activity
          </h3>
          <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
            Latest sales, stock changes, and product updates
          </p>
        </div>

        <div className="inline-flex p-0.5 rounded-xl bg-[#F3F6FA] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 shrink-0">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'sale', label: 'Sales' },
              { id: 'purchase', label: 'Stock In' },
              { id: 'other', label: 'Updates' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterType(f.id)}
              className={cn(
                'px-2 py-1 rounded-md text-[11px] font-medium transition-colors',
                filterType === f.id
                  ? 'bg-white dark:bg-slate-700 text-[#111827] dark:text-white shadow-xs'
                  : 'text-[#64748B]',
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3 flex-1">
        {visibleActivities.length === 0 ? (
          <div className="h-full min-h-[180px] flex items-center justify-center text-center px-4">
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              No activity yet. Add a product or record a sale to see updates here.
            </p>
          </div>
        ) : (
          visibleActivities.map((act, index) => {
            const cfg = EVENT_ICONS[act.type];
            const Icon = cfg.Icon;
            const linkedTx = act.transactionId
              ? transactions.find((t) => t.id === act.transactionId)
              : undefined;

            return (
              <div key={act.id} className="relative flex items-start gap-3">
                {index < visibleActivities.length - 1 && (
                  <div
                    className="absolute left-[17px] top-9 bottom-[-12px] w-px bg-[#E2E8F0] dark:bg-slate-800"
                    aria-hidden="true"
                  />
                )}

                <div
                  className={cn(
                    'w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border border-[#E2E8F0]/70 dark:border-slate-700/70',
                    cfg.bgClass,
                    cfg.colorClass,
                  )}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </div>

                <div className="flex-1 min-w-0 pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[13px] font-medium text-[#111827] dark:text-slate-100 leading-snug">
                      {act.title}
                    </p>
                    {act.amount !== undefined && (
                      <span className="text-xs font-semibold font-mono-tabular text-[#172554] dark:text-blue-300 shrink-0">
                        {formatINR(act.amount)}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5 leading-relaxed">
                    {act.subtitle}
                  </p>
                  <div className="mt-1 flex items-center gap-2 text-[11px] text-[#64748B]">
                    <span className="tabular-nums">{act.timestamp}</span>
                    {linkedTx && (
                      <>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={() => setSelectedTransaction(linkedTx)}
                          className="text-[#2563EB] hover:underline font-medium"
                        >
                          View details
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
