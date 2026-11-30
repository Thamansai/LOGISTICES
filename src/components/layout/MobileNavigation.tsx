import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { OWNER_AVATAR_URL, useLogistics } from '../../context/LogisticsContext';
import { TRACKING_PERIOD } from '../../data/mockDistributionData';
import { cn } from '../../lib/utils';
import { NAV_GROUPS } from './navConfig';

export function MobileNavigation() {
  const {
    mobileMenuOpen,
    setMobileMenuOpen,
    activeRoute,
    setActiveRoute,
    unreadNotificationCount,
  } = useLogistics();

  return (
    <AnimatePresence>
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true" aria-label="Mobile Navigation">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-[#172554]/30 backdrop-blur-[1px]"
          />

          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-[280px] max-w-[85vw] bg-white dark:bg-slate-900 h-full flex flex-col border-r border-[#E2E8F0] dark:border-slate-800 shadow-2xl"
          >
            <div className="h-[70px] px-4 flex items-center justify-between border-b border-[#E2E8F0] dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#DC2626] flex items-center justify-center text-white font-bold text-sm">
                  CC
                </div>
                <div>
                  <p className="text-sm font-bold text-[#172554] dark:text-white">Stock Manager</p>
                  <p className="text-[11px] text-[#64748B]">{TRACKING_PERIOD.hubCode}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
              {NAV_GROUPS.map((group) => (
                <div key={group.id} className="space-y-1">
                  {group.id !== 'overview' && (
                    <p className="px-3 text-[11px] font-semibold text-[#64748B] dark:text-slate-400">
                      {group.label}
                    </p>
                  )}
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeRoute === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActiveRoute(item.id);
                          setMobileMenuOpen(false);
                        }}
                        className={cn(
                          'w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition-colors',
                          isActive
                            ? 'bg-[#EFF6FF] dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400'
                            : 'text-[#64748B] dark:text-slate-400 hover:bg-[#F8FAFC] dark:hover:bg-slate-800',
                        )}
                      >
                        <Icon className="w-[18px] h-[18px] shrink-0" />
                        <span className="flex-1 text-left">{item.label}</span>
                        {item.id === 'notifications' && unreadNotificationCount > 0 && (
                          <span className="text-xs font-mono-tabular font-semibold text-[#DC2626]">
                            {unreadNotificationCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>

            <div className="p-4 border-t border-[#E2E8F0] dark:border-slate-800 flex items-center gap-3">
              <img
                src={OWNER_AVATAR_URL}
                alt="Store Owner"
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover border border-[#E2E8F0]"
              />
              <div>
                <p className="text-sm font-semibold text-[#111827] dark:text-slate-100">Store Owner</p>
                <p className="text-xs text-[#64748B]">Business Account</p>
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
