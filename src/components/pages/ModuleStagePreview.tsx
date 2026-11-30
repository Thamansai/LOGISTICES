import { ArrowLeft, Check, Moon, Plus, Sun } from 'lucide-react';
import { useLogistics } from '../../context/LogisticsContext';
import { TRACKING_PERIOD } from '../../data/mockDistributionData';
import { cn } from '../../lib/utils';
import { getNavItem } from '../layout/navConfig';
import { RecentTransactionsTable } from '../dashboard/RecentTransactionsTable';
import { ProductStockSheetTable } from '../shared/ProductStockSheetTable';

const PAGE_DESCRIPTIONS: Record<string, { badge: string; description: string }> = {
  purchases: {
    badge: 'Purchases',
    description:
      'Keep track of every stock order you buy from suppliers. Click Buy Stock anytime to add new cases and bottles.',
  },
  vehicles: {
    badge: 'Deliveries',
    description:
      'See which delivery vehicles are loaded, on the road, or finished delivering to customer shops.',
  },
  returns: {
    badge: 'Returns & Damages',
    description:
      'Record items returned by customers or bottles damaged during loading and storage.',
  },
  reports: {
    badge: 'Reports',
    description:
      'Review your daily sales, stock totals, and monthly summaries in one clear view.',
  },
  notifications: {
    badge: 'Alerts',
    description:
      'Important updates about low-stock products, pending deliveries, and daily entries.',
  },
  settings: {
    badge: 'Settings',
    description:
      'Manage your business name, currency (₹), time zone, and light or dark screen mode.',
  },
};

export function ModuleStagePreview() {
  const {
    activeRoute,
    setActiveRoute,
    openQuickAction,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    darkMode,
    setDarkMode,
    inventorySummaries,
  } = useLogistics();

  const nav = getNavItem(activeRoute);
  const meta = PAGE_DESCRIPTIONS[activeRoute] ?? {
    badge: nav.label,
    description: 'View and manage your business records below.',
  };

  if (activeRoute === 'notifications') {
    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-[#172554] dark:text-white">Notifications</h2>
            <p className="text-sm text-[#64748B] dark:text-slate-400 mt-0.5">{meta.description}</p>
          </div>
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="h-[40px] px-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-[#111827] dark:text-slate-100 inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 self-start"
          >
            <Check className="w-4 h-4 text-[#2563EB]" />
            <span>Mark all as read</span>
          </button>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] divide-y divide-[#E2E8F0] dark:divide-slate-800">
          {notifications.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#64748B]">
              No notifications right now. Low-stock alerts will appear here automatically.
            </div>
          ) : (
            notifications.map((n) => (
            <div
              key={n.id}
              className={cn(
                'p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4',
                !n.isRead && 'bg-[#EFF6FF]/40 dark:bg-blue-950/20',
              )}
            >
              <div>
                <div className="flex items-center gap-2 text-xs text-[#64748B]">
                  <span className="font-semibold text-[#111827] dark:text-slate-100">{n.title}</span>
                  <span aria-hidden="true">·</span>
                  <span>{n.timestamp}</span>
                  {!n.isRead && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#2563EB] font-semibold">New</span>
                    </>
                  )}
                </div>
                <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1">{n.message}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {!n.isRead && (
                  <button
                    type="button"
                    onClick={() => markNotificationRead(n.id)}
                    className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    Mark read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    markNotificationRead(n.id);
                    setActiveRoute(n.targetRoute);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#172554] text-white text-xs font-medium hover:bg-[#1e3a8a]"
                >
                  Open page
                </button>
              </div>
            </div>
          )))}
        </div>
      </div>
    );
  }

  if (activeRoute === 'settings') {
    return (
      <div className="space-y-6 max-w-4xl">
        <div>
          <h2 className="text-2xl font-bold text-[#172554] dark:text-white">Business Settings</h2>
          <p className="text-sm text-[#64748B] dark:text-slate-400 mt-0.5">{meta.description}</p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-6 space-y-6">
          <div className="flex items-center justify-between gap-4 pb-5 border-b border-[#E2E8F0] dark:border-slate-800">
            <div>
              <h3 className="text-sm font-semibold text-[#111827] dark:text-slate-100">
                Screen Appearance
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                Choose between light screen and dark screen mode
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              className="h-[40px] px-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 text-xs font-medium inline-flex items-center gap-2"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-[#172554]" />}
              <span>{darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700">
              <p className="text-xs text-[#64748B]">Business Name</p>
              <p className="font-semibold text-[#111827] dark:text-slate-100 mt-1">
                {TRACKING_PERIOD.businessName}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700">
              <p className="text-xs text-[#64748B]">Currency &amp; Time Zone</p>
              <p className="font-semibold font-mono-tabular text-[#111827] dark:text-slate-100 mt-1">
                {TRACKING_PERIOD.currency} (₹) · {TRACKING_PERIOD.timezone}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700">
              <p className="text-xs text-[#64748B]">Tracking Year</p>
              <p className="font-semibold text-[#111827] dark:text-slate-100 mt-1">
                {TRACKING_PERIOD.label}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700">
              <p className="text-xs text-[#64748B]">Total Products in List</p>
              <p className="font-semibold font-mono-tabular text-[#111827] dark:text-slate-100 mt-1">
                {inventorySummaries.length} products
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const quickType =
    activeRoute === 'purchases'
      ? 'purchase'
      : activeRoute === 'returns'
        ? 'return'
        : 'sale';

  const quickLabel =
    activeRoute === 'purchases'
      ? 'Buy Stock'
      : activeRoute === 'returns'
        ? 'Record Return'
        : 'Record Sale';

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <span className="text-xs font-semibold text-[#2563EB]">{meta.badge}</span>
          <h2 className="text-2xl font-bold text-[#172554] dark:text-white mt-1">{nav.label}</h2>
          <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1 max-w-2xl">
            {meta.description}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setActiveRoute('dashboard')}
            className="h-[40px] px-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </button>
          <button
            type="button"
            onClick={() => openQuickAction(quickType)}
            className="h-[40px] px-4 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>{quickLabel}</span>
          </button>
        </div>
      </div>

      {activeRoute === 'reports' && <ProductStockSheetTable />}

      <RecentTransactionsTable />
    </div>
  );
}
