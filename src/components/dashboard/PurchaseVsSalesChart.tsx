import { BarChart3 } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useLogistics } from '../../context/LogisticsContext';
import { buildChartSeriesFromTransactions } from '../../lib/calculations/inventory';
import { formatCompactINR, formatINR } from '../../lib/formatters/currency';
import { cn } from '../../lib/utils';

export function PurchaseVsSalesChart() {
  const { transactions, openQuickAction, darkMode } = useLogistics();
  const [viewMode, setViewMode] = useState<'7d' | 'weekly'>('7d');

  const data = useMemo(
    () => buildChartSeriesFromTransactions(transactions, viewMode === '7d' ? 'daily' : 'weekly'),
    [transactions, viewMode],
  );

  const totals = useMemo(
    () =>
      data.reduce(
        (acc, pt) => ({
          purchase: acc.purchase + pt.purchaseValue,
          gross: acc.gross + pt.grossSales,
          net: acc.net + pt.netSales,
        }),
        { purchase: 0, gross: 0, net: 0 },
      ),
    [data],
  );

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-5">
        <div>
          <h3 className="text-[16px] font-semibold text-[#111827] dark:text-slate-100">
            Money Spent vs Sales Income
          </h3>
          <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
            Compare stock bought, total sales billed, and net income after returns
          </p>
        </div>

        <div className="inline-flex p-0.5 rounded-xl bg-[#F3F6FA] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 self-start shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('7d')}
            className={cn(
              'px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0',
              viewMode === '7d'
                ? 'bg-white dark:bg-slate-700 text-[#111827] dark:text-white shadow-xs'
                : 'text-[#64748B] dark:text-slate-400 hover:text-[#111827]',
            )}
          >
            Daily
          </button>
          <button
            type="button"
            onClick={() => setViewMode('weekly')}
            className={cn(
              'px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0',
              viewMode === 'weekly'
                ? 'bg-white dark:bg-slate-700 text-[#111827] dark:text-white shadow-xs'
                : 'text-[#64748B] dark:text-slate-400 hover:text-[#111827]',
            )}
          >
            Weekly
          </button>
        </div>
      </div>

      {/* Distinct metric breakdown */}
      <div className="grid grid-cols-3 gap-3 pb-4 mb-4 border-b border-[#E2E8F0] dark:border-slate-800">
        <div>
          <p className="text-xs text-[#64748B] dark:text-slate-400">Stock Bought</p>
          <p className="text-base sm:text-lg font-bold font-mono-tabular text-[#172554] dark:text-slate-100 mt-0.5">
            {formatCompactINR(totals.purchase)}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#64748B] dark:text-slate-400">Total Sales</p>
          <p className="text-base sm:text-lg font-bold font-mono-tabular text-[#2563EB] mt-0.5">
            {formatCompactINR(totals.gross)}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#64748B] dark:text-slate-400">Net Income</p>
          <p className="text-base sm:text-lg font-bold font-mono-tabular text-[#16A34A] dark:text-emerald-400 mt-0.5">
            {formatCompactINR(totals.net)}
          </p>
        </div>
      </div>

      <div className="h-[250px] w-full">
        {data.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center rounded-xl border border-dashed border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC]/80 dark:bg-slate-800/30 px-4 text-center">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-[#16A34A] flex items-center justify-center mb-2.5">
              <BarChart3 className="w-5 h-5" aria-hidden="true" />
            </div>
            <p className="text-xs font-medium text-[#111827] dark:text-slate-200">
              No purchases or sales yet
            </p>
            <p className="text-xs text-[#64748B] dark:text-slate-400 max-w-xs mt-1">
              Record a stock purchase or sale to compare spending against income.
            </p>
            <button
              type="button"
              onClick={() => openQuickAction('purchase')}
              className="mt-3 px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-[#2563EB] text-xs font-medium text-[#172554] dark:text-slate-100 transition-colors"
            >
              Buy Stock
            </button>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              barGap={6}
              barCategoryGap="26%"
              margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" opacity={0.65} />
              <XAxis
                dataKey="label"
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
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
              <Bar dataKey="purchaseValue" name="Stock Bought" fill={darkMode ? '#94A3B8' : '#172554'} radius={[6, 6, 0, 0]} maxBarSize={28} />
              <Bar dataKey="grossSales" name="Total Sales" fill="#2563EB" radius={[6, 6, 0, 0]} maxBarSize={28} />
              <Bar dataKey="netSales" name="Net Income" fill="#16A34A" radius={[6, 6, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
