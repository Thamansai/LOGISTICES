import { ChevronDown, ChevronRight, LogOut, PanelLeftClose, PanelLeftOpen, Settings, User } from 'lucide-react';
import { useState } from 'react';
import { OWNER_AVATAR_URL, useLogistics } from '../../context/LogisticsContext';
import { cn } from '../../lib/utils';
import { NAV_GROUPS } from './navConfig';

export function Sidebar() {
  const {
    activeRoute,
    setActiveRoute,
    sidebarCollapsed,
    setSidebarCollapsed,
    unreadNotificationCount,
    products,
    showToast,
  } = useLogistics();

  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const toggleGroup = (groupId: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  return (
    <aside
      aria-label="Primary Sidebar"
      className={cn(
        'hidden lg:flex flex-col shrink-0 bg-white dark:bg-slate-900 border-r border-[#E2E8F0] dark:border-slate-800 h-screen sticky top-0 transition-[width] duration-250 ease-out select-none z-30',
        sidebarCollapsed ? 'w-[76px]' : 'w-[250px]',
      )}
    >
      {/* Sidebar Header */}
      <div className="h-[70px] px-4 flex items-center justify-between border-b border-[#E2E8F0] dark:border-slate-800 shrink-0">
        <div className={cn('flex items-center gap-2.5 min-w-0', sidebarCollapsed && 'justify-center w-full')}>
          <div
            className="w-9 h-9 rounded-xl bg-[#DC2626] flex items-center justify-center text-white font-bold text-sm shrink-0 shadow-xs"
            aria-hidden="true"
          >
            CC
          </div>
          {!sidebarCollapsed && (
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#172554] dark:text-white truncate leading-tight">
                Stock Manager
              </p>
              <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate">
                Coca-Cola Store
              </p>
            </div>
          )}
        </div>
        {!sidebarCollapsed && (
          <button
            type="button"
            onClick={() => setSidebarCollapsed(true)}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#111827] hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-100 transition-colors shrink-0"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}
      </div>

      {sidebarCollapsed && (
        <div className="px-3 pt-3 flex justify-center">
          <button
            type="button"
            onClick={() => setSidebarCollapsed(false)}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="p-2 rounded-lg text-[#64748B] hover:text-[#111827] hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-100 transition-colors"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation List */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
        {NAV_GROUPS.map((group) => {
          const isGroupCollapsed = collapsedGroups[group.id] ?? false;
          const showGroupLabel = !sidebarCollapsed && group.id !== 'overview';

          return (
            <div key={group.id} className="space-y-1">
              {showGroupLabel && (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  aria-expanded={!isGroupCollapsed}
                  className="w-full px-2.5 py-1 flex items-center justify-between text-[11px] font-semibold text-[#64748B] dark:text-slate-400 hover:text-[#111827] dark:hover:text-slate-200 transition-colors"
                >
                  <span>{group.label}</span>
                  {isGroupCollapsed ? (
                    <ChevronRight className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              )}

              {(!isGroupCollapsed || sidebarCollapsed) && (
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeRoute === item.id;
                    const countLabel =
                      item.id === 'notifications' && unreadNotificationCount > 0
                        ? unreadNotificationCount
                        : item.id === 'products'
                          ? products.length
                          : null;

                    return (
                      <div key={item.id} className="relative group">
                        <button
                          type="button"
                          onClick={() => setActiveRoute(item.id)}
                          aria-current={isActive ? 'page' : undefined}
                          aria-label={item.label}
                          className={cn(
                            'relative w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] transition-all duration-150',
                            sidebarCollapsed && 'justify-center px-0',
                            isActive
                              ? 'bg-[#EFF6FF] dark:bg-blue-950/60 text-[#172554] dark:text-white font-semibold'
                              : 'font-medium text-[#64748B] dark:text-slate-400 hover:bg-[#F3F6FA] dark:hover:bg-slate-800/70 hover:text-[#111827] dark:hover:text-slate-100',
                          )}
                        >
                          {isActive && !sidebarCollapsed && (
                            <span
                              className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-[#2563EB]"
                              aria-hidden="true"
                            />
                          )}
                          <Icon
                            className={cn(
                              'w-[18px] h-[18px] shrink-0 transition-colors',
                              isActive
                                ? 'text-[#2563EB] dark:text-blue-400'
                                : 'text-[#64748B] dark:text-slate-400 group-hover:text-[#111827] dark:group-hover:text-slate-100',
                            )}
                            aria-hidden="true"
                          />
                          {!sidebarCollapsed && (
                            <>
                              <span className="flex-1 text-left truncate whitespace-nowrap">
                                {item.label}
                              </span>
                              {countLabel !== null && (
                                <span
                                  className={cn(
                                    'text-[11px] font-mono-tabular',
                                    item.id === 'notifications'
                                      ? 'text-[#DC2626] dark:text-rose-400 font-semibold'
                                      : 'text-[#64748B] dark:text-slate-500',
                                  )}
                                >
                                  {countLabel}
                                </span>
                              )}
                            </>
                          )}
                        </button>

                        {/* Tooltip when sidebar collapsed */}
                        {sidebarCollapsed && (
                          <div
                            role="tooltip"
                            className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute left-[68px] top-1/2 -translate-y-1/2 z-50 px-2.5 py-1.5 rounded-lg bg-[#172554] text-white text-xs font-medium whitespace-nowrap shadow-lg"
                          >
                            {item.label}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Sidebar Footer Profile */}
      <div className="p-3 border-t border-[#E2E8F0] dark:border-slate-800 relative">
        {profileMenuOpen && !sidebarCollapsed && (
          <div className="absolute bottom-[74px] left-3 right-3 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-xl shadow-lg p-1.5 z-40">
            <button
              type="button"
              onClick={() => {
                setProfileMenuOpen(false);
                setActiveRoute('settings');
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#111827] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800"
            >
              <User className="w-3.5 h-3.5 text-[#64748B]" />
              <span>Business Profile</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setProfileMenuOpen(false);
                setActiveRoute('settings');
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#111827] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800"
            >
              <Settings className="w-3.5 h-3.5 text-[#64748B]" />
              <span>Hub Preferences</span>
            </button>
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  showToast('Workspace saved locally in your browser');
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#DC2626] hover:bg-red-50 dark:hover:bg-red-950/30"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Reset View</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              if (sidebarCollapsed) {
                setActiveRoute('settings');
              } else {
                setProfileMenuOpen((p) => !p);
              }
            }}
            aria-label="User profile menu"
            className={cn(
              'w-full flex items-center gap-2.5 p-2 rounded-xl hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors',
              sidebarCollapsed && 'justify-center',
            )}
          >
            <img
              src={OWNER_AVATAR_URL}
              alt="Store Owner"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-full object-cover border border-[#E2E8F0] dark:border-slate-700 shrink-0 bg-slate-200"
            />
            {!sidebarCollapsed && (
              <>
                <div className="flex-1 min-w-0 text-left">
                  <p className="text-[13px] font-semibold text-[#111827] dark:text-slate-100 truncate">
                    Store Owner
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate">
                    Business Account
                  </p>
                </div>
                <ChevronDown className="w-4 h-4 text-[#64748B] shrink-0" />
              </>
            )}
          </button>
      </div>
    </aside>
  );
}
