import { AlertTriangle, FileSpreadsheet, PackagePlus } from 'lucide-react';
import { useMemo } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { useLogistics } from '../../context/LogisticsContext';
import { formatNumberIN, formatStockLabel } from '../../lib/formatters/currency';
import { StatusBadge } from '../shared/StatusBadge';

const CATEGORY_COLORS: Record<string, string> = {
  'Sparkling Soft Drinks': '#172554',
  'Zero & Diet': '#2563EB',
  'Juices & Fruit Drinks': '#D97706',
  'Hydration & Water': '#0EA5E9',
  'Energy & Mixers': '#DC2626',
};

export function StockOverviewCard() {
  const { inventorySummaries, openQuickAction, setImportModalOpen } = useLogistics();

  const stats = useMemo(() => {
    const totalCases = inventorySummaries.reduce((s, i) => s + i.closing.cases, 0);
    const totalLoose = inventorySummaries.reduce((s, i) => s + i.closing.loose, 0);

    const catMap = new Map<string, number>();
    for (const item of inventorySummaries) {
      catMap.set(
        item.product.category,
        (catMap.get(item.product.category) ?? 0) + item.closing.cases,
      );
    }

    const categories = Array.from(catMap.entries()).map(([name, cases]) => ({
      name,
      cases,
      color: CATEGORY_COLORS[name] ?? '#64748B',
    }));

    const lowAndOut = inventorySummaries
      .filter((i) => i.status === 'Low Stock' || i.status === 'Out of Stock')
      .sort((a, b) => a.closing.cases - b.closing.cases);

    const outOfStockCount = lowAndOut.filter((i) => i.status === 'Out of Stock').length;

    return {
      totalCases,
      totalLoose,
      categories,
      lowAndOut,
      outOfStockCount,
    };
  }, [inventorySummaries]);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col flex-1">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="text-[16px] font-semibold text-[#111827] dark:text-slate-100">
            Stock Summary &amp; Low Stock
          </h3>
          <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5 tabular-nums">
            {formatNumberIN(stats.totalCases)} cases · {formatNumberIN(stats.totalLoose)} loose bottles across {inventorySummaries.length} products
          </p>
        </div>
        <div className="text-right shrink-0">
          <span className="text-xs font-medium text-[#DC2626] tabular-nums">
            {stats.lowAndOut.length} low · {stats.outOfStockCount} out
          </span>
        </div>
      </div>

      {/* Donut Chart + Category Breakdown */}
      {inventorySummaries.length === 0 ? (
        <div className="py-10 flex flex-col items-center justify-center text-center border-b border-[#E2E8F0] dark:border-slate-800">
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            No products added yet. Add your first product to see stock breakdown here.
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => openQuickAction('product')}
              className="px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs font-medium inline-flex items-center gap-1.5"
            >
              <PackagePlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add First Product</span>
            </button>
            <button
              type="button"
              onClick={() => setImportModalOpen(true)}
              className="px-3.5 py-2 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-[#2563EB] text-[#111827] dark:text-slate-100 text-xs font-medium inline-flex items-center gap-1.5"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
              <span>Import from Excel</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-4 items-center pb-5 border-b border-[#E2E8F0] dark:border-slate-800">
          <div className="sm:col-span-2 h-[170px] relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.categories}
                  dataKey="cases"
                  nameKey="name"
                  innerRadius={48}
                  outerRadius={72}
                  paddingAngle={2}
                >
                  {stats.categories.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} stroke="none" />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const item = payload[0];
                    return (
                      <div className="rounded-lg bg-[#172554] text-white px-3 py-1.5 text-xs shadow-lg">
                        <p className="font-medium">{item.name}</p>
                        <p className="font-mono-tabular text-blue-200">{item.value} cases</p>
                      </div>
                    );
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-lg font-bold font-mono-tabular text-[#111827] dark:text-white">
                {formatNumberIN(stats.totalCases)}
              </span>
              <span className="text-[11px] text-[#64748B]">Cases</span>
            </div>
          </div>

          <div className="sm:col-span-3 space-y-3">
            {stats.categories.map((cat) => {
              const pct = stats.totalCases > 0 ? Math.round((cat.cases / stats.totalCases) * 100) : 0;
              return (
                <div key={cat.name} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: cat.color }}
                        aria-hidden="true"
                      />
                      <span className="text-[#111827] dark:text-slate-200 truncate font-medium">{cat.name}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 font-mono-tabular">
                      <span className="font-semibold text-[#111827] dark:text-slate-100">
                        {formatNumberIN(cat.cases)} cs
                      </span>
                      <span className="text-[#64748B] w-8 text-right">{pct}%</span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#F1F5F9] dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: cat.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Compact Low-Stock Alert List */}
      <div className="mt-4 flex-1 flex flex-col">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-xs font-semibold text-[#111827] dark:text-slate-200 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
            <span>Products Running Low on Stock</span>
          </span>
          <span className="text-[11px] text-[#64748B]">Click to add stock</span>
        </div>

        {stats.lowAndOut.length === 0 ? (
          <div className="py-6 text-center text-xs text-[#64748B]">
            All products have enough stock right now.
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {stats.lowAndOut.slice(0, 5).map((item) => (
              <div
                key={item.product.id}
                className="py-2.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs sm:text-[13px] font-medium text-[#111827] dark:text-slate-100 truncate">
                    {item.product.name}
                  </p>
                  <div className="flex items-center gap-2 text-[11px] text-[#64748B] dark:text-slate-400 font-mono-tabular">
                    <span>{item.product.sku}</span>
                    <span aria-hidden="true">·</span>
                    <span>Min {item.product.reorderLevelCases} cs</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <p className="text-xs font-semibold font-mono-tabular text-[#111827] dark:text-slate-100">
                      {formatStockLabel(item.closing.cases, item.closing.loose)}
                    </p>
                    <StatusBadge label={item.status} />
                  </div>
                  <button
                    type="button"
                    onClick={() => openQuickAction('purchase', item.product.id)}
                    aria-label={`Restock ${item.product.name}`}
                    className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 hover:border-[#2563EB] hover:text-[#2563EB] text-xs font-medium text-[#172554] dark:text-slate-200 inline-flex items-center gap-1 transition-colors"
                  >
                    <PackagePlus className="w-3.5 h-3.5" />
                    <span>Restock</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
