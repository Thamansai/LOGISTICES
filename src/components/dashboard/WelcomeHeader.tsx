import { FileSpreadsheet, PackagePlus, Plus } from 'lucide-react';
import { useLogistics } from '../../context/LogisticsContext';
import { TRACKING_PERIOD } from '../../data/mockDistributionData';
import { cn } from '../../lib/utils';
import type { DateRangeKey } from '../../types/logistics';

export type DashboardSubTab = 'overview' | 'stock_health' | 'ledger';

const DATE_OPTIONS: { key: DateRangeKey; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: '7d', label: '7 Days' },
  { key: '30d', label: '30 Days' },
  { key: 'annual', label: '1-Year' },
];

const SUB_TABS: { key: DashboardSubTab; label: string }[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'stock_health', label: 'Stock Summary' },
  { key: 'ledger', label: 'Recent History' },
];

export function WelcomeHeader({
  activeTab,
  onTabChange,
}: {
  activeTab: DashboardSubTab;
  onTabChange: (tab: DashboardSubTab) => void;
}) {
  const { dateRange, setDateRange, openQuickAction, setImportModalOpen } = useLogistics();

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <section className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3.5">
        <div className="min-w-0">
          <h2 className="text-[22px] sm:text-[26px] font-bold tracking-tight text-[#172554] dark:text-white leading-tight text-balance">
            {greeting}, Welcome back
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#64748B] dark:text-slate-400">
            <span className="font-medium text-[#111827] dark:text-slate-200">
              {TRACKING_PERIOD.businessName}
            </span>
            {' · Daily stock, sales & warranty overview'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setImportModalOpen(true)}
            className="h-10 px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 hover:border-[#2563EB] hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-[#172554] dark:text-slate-100 text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#16A34A] shrink-0" aria-hidden="true" />
            <span>Import Excel</span>
          </button>

          <button
            type="button"
            data-add-product-trigger
            onClick={() => openQuickAction('product')}
            className="h-10 px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 hover:border-[#2563EB] hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-[#172554] dark:text-slate-100 text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
          >
            <PackagePlus className="w-4 h-4 text-[#2563EB] shrink-0" aria-hidden="true" />
            <span>Add Product</span>
          </button>

          <button
            type="button"
            onClick={() => openQuickAction('sale')}
            className="h-10 px-4 rounded-xl bg-[#DC2626] hover:bg-[#b91c1c] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 shadow-[0_1px_3px_rgba(220,38,38,0.28)]"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Record Sale</span>
          </button>
        </div>
      </div>

      {/* Sub-navigation Tabs + Date Filter Toolbar */}
      <div className="border-b border-[#E2E8F0] dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 pb-0.5">
        <div className="flex items-center gap-6 overflow-x-auto">
          {SUB_TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onTabChange(tab.key)}
                className={cn(
                  'pb-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0',
                  active
                    ? 'border-[#2563EB] text-[#172554] dark:text-white font-semibold'
                    : 'border-transparent text-[#64748B] dark:text-slate-400 hover:text-[#111827] dark:hover:text-slate-200',
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div
          role="group"
          aria-label="Dashboard date range"
          className="inline-flex items-center p-1 mb-2 rounded-xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 self-start sm:self-auto shrink-0 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
        >
          {DATE_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setDateRange(opt.key)}
              className={cn(
                'px-2.5 sm:px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0',
                dateRange === opt.key
                  ? 'bg-[#172554] text-white dark:bg-[#2563EB]'
                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#111827] dark:hover:text-slate-100',
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
