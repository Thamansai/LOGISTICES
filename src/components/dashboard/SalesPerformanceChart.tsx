import { TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useLogistics } from '../../context/LogisticsContext';
import { buildChartSeriesFromTransactions } from '../../lib/calculations/inventory';
import { formatCompactINR, formatINR } from '../../lib/formatters/currency';
import { cn } from '../../lib/utils';

type Granularity = 'daily' | 'weekly' | 'monthly';

export function SalesPerformanceChart() {
  const { transactions, openQuickAction } = useLogistics();
  const [granularity, setGranularity] = useState<Granularity>('daily');
  const [showPrevious, setShowPrevious] = useState(true);

  const chartData = useMemo(
    () => buildChartSeriesFromTransactions(transactions, granularity),
    [granularity, transactions],
  );

  const totalCurrent = chartData.reduce((s, d) => s + d.currentRevenue, 0);
  const totalPrevious = chartData.reduce((s, d) => s + d.previousRevenue, 0);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
        <div className="min-w-0">
          <h3 className="text-[16px] font-semibold text-[#111827] dark:text-slate-100">
            Income Over Time
          </h3>
          <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5 truncate">
            Net money earned from sales
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowPrevious((v) => !v)}
            aria-pressed={showPrevious}
            className={cn(
              'px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0',
              showPrevious
                ? 'border-[#2563EB]/30 bg-[#EFF6FF] dark:bg-blue-950/40 text-[#2563EB] dark:text-blue-300'
                : 'border-[#E2E8F0] dark:border-slate-700 text-[#64748B] hover:text-[#111827]',
            )}
          >
            Compare Earlier
          </button>

          <div className="inline-flex p-0.5 rounded-xl bg-[#F3F6FA] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 shrink-0">
            {(
              [
                { id: 'daily', label: 'Daily' },
                { id: 'weekly', label: 'Weekly' },
                { id: 'monthly', label: 'Monthly' },
              ] as const
            ).map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGranularity(g.id)}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap',
                  granularity === g.id
                    ? 'bg-white dark:bg-slate-700 text-[#111827] dark:text-white shadow-xs'
                    : 'text-[#64748B] dark:text-slate-400 hover:text-[#111827] dark:hover:text-slate-100',
                )}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Summary metric row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pb-4 mb-4 border-b border-[#E2E8F0] dark:border-slate-800">
        <div>
          <p className="text-xs text-[#64748B] dark:text-slate-400 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#2563EB]" aria-hidden="true" />
            <span>This Period</span>
          </p>
          <p className="text-lg font-bold font-mono-tabular text-[#172554] dark:text-white mt-0.5">
            {formatINR(totalCurrent)}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#64748B] dark:text-slate-400 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#94A3B8]" aria-hidden="true" />
            <span>Earlier Period</span>
          </p>
          <p className="text-lg font-bold font-mono-tabular text-[#64748B] dark:text-slate-300 mt-0.5">
            {formatINR(totalPrevious)}
          </p>
        </div>
        <div className="col-span-2 sm:col-span-1">
          <p className="text-xs text-[#64748B] dark:text-slate-400">Change</p>
          <p className="text-lg font-bold font-mono-tabular text-[#16A34A] dark:text-emerald-400 mt-0.5">
            {totalPrevious > 0
              ? `${totalCurrent >= totalPrevious ? '+' : ''}${(((totalCurrent - totalPrevious) / totalPrevious) * 100).toFixed(1)}%`
              : '—'}
          </p>
        </div>
      </div>

      <div className="h-[250px] w-full">
        {chartData.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center rounded-xl border border-dashed border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC]/80 dark:bg-slate-800/30 px-4 text-center">
            <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] dark:bg-blue-950/50 text-[#2563EB] flex items-center justify-center mb-2.5">
              <TrendingUp className="w-5 h-5" aria-hidden="true" />
            </div>
            <p className="text-xs font-medium text-[#111827] dark:text-slate-200">
              No sales recorded yet
            </p>
            <p className="text-xs text-[#64748B] dark:text-slate-400 max-w-xs mt-1">
              Record your first sale or import an Excel sheet to chart income trends.
            </p>
            <button
              type="button"
              onClick={() => openQuickAction('sale')}
              className="mt-3 px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs font-medium transition-colors"
            >
              Record First Sale
            </button>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="salesRevFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563EB" stopOpacity={0.22} />
                  <stop offset="100%" stopColor="#2563EB" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" opacity={0.65} />
              <XAxis
                dataKey="label"
                padding={{ left: 20, right: 20 }}
                tick={{ fontSize: 12, fill: '#64748B' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => formatCompactINR(v)}
                tick={{ fontSize: 11, fill: '#64748B' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  return (
                    <div className="rounded-xl bg-[#172554] text-white px-3.5 py-2.5 shadow-xl text-xs space-y-1">
                      <p className="font-semibold text-blue-200">{label}</p>
                      {payload.map((entry) => (
                        <div key={entry.name} className="flex items-center justify-between gap-4">
                          <span className="text-slate-300">{entry.name}:</span>
                          <span className="font-mono-tabular font-semibold">
                            {formatINR(Number(entry.value ?? 0))}
                          </span>
                        </div>
                      ))}
                    </div>
                  );
                }}
              />
              {showPrevious && (
                <Area
                  type="monotone"
                  dataKey="previousRevenue"
                  name="Earlier Period"
                  stroke="#94A3B8"
                  strokeWidth={1.75}
                  strokeDasharray="4 4"
                  fill="none"
                />
              )}
              <Area
                type="monotone"
                dataKey="currentRevenue"
                name="Sales Income"
                stroke="#2563EB"
                strokeWidth={2.5}
                fill="url(#salesRevFill)"
                dot={chartData.length <= 4 ? { r: 4, fill: '#2563EB', stroke: '#FFFFFF', strokeWidth: 2 } : false}
                activeDot={{ r: 5, fill: '#DC2626', stroke: '#FFFFFF', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
