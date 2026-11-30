import {
  AlertTriangle,
  Bell,
  Boxes,
  Check,
  ChevronDown,
  FileSpreadsheet,
  Menu,
  Moon,
  PackagePlus,
  Plus,
  RotateCcw,
  Search,
  ShoppingBag,
  Sun,
  TrendingUp,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { OWNER_AVATAR_URL, useLogistics } from '../../context/LogisticsContext';
import { cn } from '../../lib/utils';
import type { QuickActionType } from '../../types/logistics';
import { getNavItem } from './navConfig';

const QUICK_ACTION_ITEMS: { type: QuickActionType; label: string; icon: typeof Plus }[] = [
  { type: 'product', label: 'Add Product', icon: PackagePlus },
  { type: 'sale', label: 'Record Sale', icon: TrendingUp },
  { type: 'purchase', label: 'Buy Stock', icon: ShoppingBag },
  { type: 'adjustment', label: 'Modify Stock', icon: Boxes },
  { type: 'return', label: 'Record Return', icon: RotateCcw },
  { type: 'damage', label: 'Record Damage', icon: AlertTriangle },
];

export function Topbar() {
  const {
    activeRoute,
    setActiveRoute,
    setMobileMenuOpen,
    setSearchOpen,
    openQuickAction,
    setImportModalOpen,
    notifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    darkMode,
    setDarkMode,
  } = useLogistics();

  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [notifMenuOpen, setNotifMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const quickRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const currentNav = getNavItem(activeRoute);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (quickRef.current && !quickRef.current.contains(target)) setQuickMenuOpen(false);
      if (notifRef.current && !notifRef.current.contains(target)) setNotifMenuOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <header className="h-[70px] bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-[#E2E8F0] dark:border-slate-800 px-4 sm:px-6 xl:px-7 flex items-center justify-between gap-4 sticky top-0 z-20">
      {/* Left: Mobile trigger + Breadcrumb + Current Page Name */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-[#111827] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-1.5 text-xs text-[#64748B] dark:text-slate-400">
            <button
              type="button"
              onClick={() => setActiveRoute('dashboard')}
              className="hover:text-[#172554] dark:hover:text-slate-200 transition-colors"
            >
              Home
            </button>
            {currentNav.id !== 'dashboard' && (
              <>
                <span aria-hidden="true">/</span>
                <span>{currentNav.breadcrumbGroup}</span>
              </>
            )}
            <span aria-hidden="true">/</span>
            <span className="text-[#111827] dark:text-slate-200 font-medium">{currentNav.label}</span>
          </nav>
          <h1 className="text-base sm:text-lg font-semibold text-[#111827] dark:text-slate-100 truncate">
            {currentNav.label}
          </h1>
        </div>
      </div>

      {/* Right: Global Search, Quick Action, Notification Bell, User Avatar */}
      <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
        {/* Global Search Trigger */}
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          aria-label="Search products and bills (Ctrl+K)"
          className="h-[38px] sm:h-[40px] w-[38px] sm:w-[240px] lg:w-[280px] sm:px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 flex items-center justify-center sm:justify-between gap-2 text-xs text-[#64748B] dark:text-slate-400 transition-colors"
        >
          <span className="flex items-center gap-2 truncate">
            <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline truncate">Search products, bills, names...</span>
          </span>
          <kbd className="hidden md:inline-flex items-center px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 font-mono-tabular text-[10px] text-[#64748B]">
            Ctrl+K
          </kbd>
        </button>

        {/* Quick Action Dropdown */}
        <div className="relative" ref={quickRef}>
          <button
            type="button"
            onClick={() => setQuickMenuOpen((o) => !o)}
            aria-expanded={quickMenuOpen}
            aria-haspopup="menu"
            aria-label="Quick Action"
            className="h-[38px] sm:h-[40px] px-2.5 sm:px-3.5 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs sm:text-sm font-medium inline-flex items-center gap-1 sm:gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Quick Action</span>
            <ChevronDown className="w-3.5 h-3.5 opacity-80" aria-hidden="true" />
          </button>

          {quickMenuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-56 rounded-xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 shadow-xl py-1.5 z-40"
            >
              {QUICK_ACTION_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.type}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setQuickMenuOpen(false);
                      openQuickAction(item.type);
                    }}
                    className="w-full px-3.5 py-2.5 flex items-center gap-2.5 text-xs font-medium text-[#111827] dark:text-slate-100 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-left transition-colors"
                  >
                    <Icon className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
              <div className="my-1 border-t border-[#E2E8F0] dark:border-slate-800" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setQuickMenuOpen(false);
                  setImportModalOpen(true);
                }}
                className="w-full px-3.5 py-2.5 flex items-center gap-2.5 text-xs font-medium text-[#111827] dark:text-slate-100 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-left transition-colors"
              >
                <FileSpreadsheet className="w-4 h-4 text-[#16A34A]" aria-hidden="true" />
                <span>Import from Excel</span>
              </button>
            </div>
          )}
        </div>

        {/* Light / Dark Mode Switch */}
        <button
          type="button"
          onClick={() => setDarkMode(!darkMode)}
          aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className="hidden sm:flex w-[40px] h-[40px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-[#F3F6FA] dark:hover:bg-slate-800 items-center justify-center text-[#64748B] hover:text-[#111827] dark:text-slate-300 dark:hover:text-white transition-colors"
        >
          {darkMode ? <Sun className="w-[18px] h-[18px] text-amber-400" aria-hidden="true" /> : <Moon className="w-[18px] h-[18px]" aria-hidden="true" />}
        </button>

        {/* Notifications Bell */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifMenuOpen((o) => !o)}
            aria-label={`Notifications (${unreadNotificationCount} unread)`}
            aria-expanded={notifMenuOpen}
            className="relative w-[40px] h-[40px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-[#F3F6FA] dark:hover:bg-slate-800 flex items-center justify-center text-[#111827] dark:text-slate-200 transition-colors"
          >
            <Bell className="w-[18px] h-[18px]" aria-hidden="true" />
            {unreadNotificationCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-bold font-mono-tabular flex items-center justify-center">
                {unreadNotificationCount}
              </span>
            )}
          </button>

          {notifMenuOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 shadow-2xl overflow-hidden z-40">
              <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
                <span className="text-sm font-semibold text-[#111827] dark:text-slate-100">
                  Notifications ({unreadNotificationCount} unread)
                </span>
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="text-xs font-medium text-[#2563EB] hover:underline inline-flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Mark all read</span>
                </button>
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-[#E2E8F0] dark:divide-slate-800">
                {notifications.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-[#64748B]">
                    No notifications yet.
                  </p>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        markNotificationRead(n.id);
                        setNotifMenuOpen(false);
                        setActiveRoute(n.targetRoute);
                      }}
                      className={cn(
                        'w-full px-4 py-3 text-left hover:bg-[#F8FAFC] dark:hover:bg-slate-800/70 transition-colors flex flex-col gap-1',
                        !n.isRead && 'bg-[#EFF6FF]/50 dark:bg-blue-950/20',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#111827] dark:text-slate-100">
                          {n.title}
                        </span>
                        <span className="text-[11px] text-[#64748B] shrink-0">{n.timestamp}</span>
                      </div>
                      <p className="text-xs text-[#64748B] dark:text-slate-400 line-clamp-2">
                        {n.message}
                      </p>
                    </button>
                  ))
                )}
              </div>
              <div className="px-4 py-2.5 border-t border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => {
                    setNotifMenuOpen(false);
                    setActiveRoute('notifications');
                  }}
                  className="w-full text-center text-xs font-medium text-[#2563EB] hover:underline"
                >
                  View All Notifications
                </button>
              </div>
            </div>
          )}
        </div>

        {/* User Avatar Profile Dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setProfileOpen((o) => !o)}
            aria-label="Open account dropdown"
            className="flex items-center gap-2 p-1 rounded-xl hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors"
          >
            <img
              src={OWNER_AVATAR_URL}
              alt="Store Owner"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover border border-[#E2E8F0] dark:border-slate-700 bg-slate-200"
            />
            <ChevronDown className="hidden sm:block w-3.5 h-3.5 text-[#64748B]" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 shadow-xl p-2 z-40">
              <div className="px-3 py-2 border-b border-[#E2E8F0] dark:border-slate-800 mb-1">
                <p className="text-xs font-semibold text-[#111827] dark:text-slate-100">Store Owner</p>
                <p className="text-[11px] text-[#64748B] dark:text-slate-400">Business Account</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  setActiveRoute('settings');
                }}
                className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-[#111827] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800"
              >
                Business Settings
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  setActiveRoute('notifications');
                }}
                className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-[#111827] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800"
              >
                Low-Stock Alerts
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
