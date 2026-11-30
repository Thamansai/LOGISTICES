import { Plus } from 'lucide-react';
import { useMemo } from 'react';
import { useLogistics } from '../../context/LogisticsContext';
import { computeSalesVolumeAndIncome } from '../../lib/calculations/inventory';
import { formatINR, formatNumberIN } from '../../lib/formatters/currency';
import { PurchaseVsSalesChart } from '../dashboard/PurchaseVsSalesChart';
import { RecentTransactionsTable } from '../dashboard/RecentTransactionsTable';
import { SalesPerformanceChart } from '../dashboard/SalesPerformanceChart';

export function SalesIncomePage() {
  const { transactions, openQuickAction } = useLogistics();

  const summary = useMemo(
    () => computeSalesVolumeAndIncome(transactions),
    [transactions],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="text-[26px] font-bold text-[#172554] dark:text-white leading-tight">
            Sales Volume &amp; Income
          </h2>
          <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1">
            See how many cases you sold, total money earned, and net income after returns.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openQuickAction('sale')}
          className="h-[42px] px-4 rounded-xl bg-[#DC2626] hover:bg-[#b91c1c] text-white text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 self-start transition-colors"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>New Sale</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-4">
          <p className="text-xs font-medium text-[#64748B]">Total Sales Volume</p>
          <p className="text-2xl font-bold font-mono-tabular text-[#172554] dark:text-blue-300 mt-1">
            {formatNumberIN(summary.totalCasesSold)} cs · {summary.totalLooseSold} btl
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            Across {summary.salesOrderCount} sales bills
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-4">
          <p className="text-xs font-medium text-[#64748B]">Total Sales Income</p>
          <p className="text-2xl font-bold font-mono-tabular text-[#2563EB] mt-1">
            {formatINR(summary.grossIncome)}
          </p>
          <p className="text-xs text-[#64748B] mt-1">Total billed before returns</p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-4">
          <p className="text-xs font-medium text-[#64748B]">Returns Deducted</p>
          <p className="text-2xl font-bold font-mono-tabular text-[#D97706] mt-1">
            {formatINR(summary.returnsAmount)}
          </p>
          <p className="text-xs text-[#64748B] mt-1">Returned bottles &amp; crates</p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-4">
          <p className="text-xs font-medium text-[#64748B]">Net Income</p>
          <p className="text-2xl font-bold font-mono-tabular text-[#16A34A] dark:text-emerald-400 mt-1">
            {formatINR(summary.netIncome)}
          </p>
          <p className="text-xs text-[#64748B] mt-1">Sales income minus returns</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <SalesPerformanceChart />
        <PurchaseVsSalesChart />
      </div>

      <RecentTransactionsTable />
    </div>
  );
}
