import {
  Building2,
  FileSpreadsheet,
  Lock,
  MapPin,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  PlusCircle,
  Receipt,
  Settings,
  ShieldCheck,
  Store,
  Tags,
  User,
  Users,
} from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useSettings } from '../../context/SettingsContext';
import { useTranslation } from '../../i18n/useTranslation';

function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export const NAV_ITEMS = [
  { id: 'new-bill', labelKey: 'nav.newBill', icon: PlusCircle, group: 'workspace' },
  { id: 'bills', labelKey: 'nav.bills', icon: Receipt, group: 'workspace' },
  { id: 'reports', labelKey: 'nav.reports', icon: FileSpreadsheet, group: 'workspace' },
  { id: 'products', labelKey: 'nav.products', icon: Package, group: 'catalog' },
  { id: 'companies', labelKey: 'nav.companies', icon: Building2, group: 'catalog' },
  { id: 'categories', labelKey: 'nav.categories', icon: Tags, group: 'catalog' },
  { id: 'sellers', labelKey: 'nav.sellers', icon: Users, group: 'catalog' },
  { id: 'settings', labelKey: 'nav.settings', icon: Settings, group: 'system', ownerProtected: true },
];

const NAV_GROUPS = [
  { id: 'workspace', titleKey: 'nav.workspaceGroup' },
  { id: 'catalog', titleKey: 'nav.catalogGroup' },
  { id: 'system', titleKey: 'nav.systemGroup' },
];

export default function Navigation({
  activeTab,
  onTabChange,
  shopName,
  shopLocation,
  collapsed = false,
  onToggleCollapse,
}) {
  const { t } = useTranslation();
  const { isOwner } = useSettings();

  return (
    <>
      {/* Desktop Left Navigation Sidebar Rail */}
      <aside
        aria-label="Primary Navigation"
        className={cn(
          'hidden md:sticky md:top-0 md:z-40 md:flex md:h-screen md:shrink-0 md:flex-col md:border-r md:border-slate-200/80 md:bg-white/90 md:backdrop-blur-xl md:transition-all md:duration-200 dark:border-slate-800/90 dark:bg-slate-900/95',
          collapsed ? 'md:w-[76px]' : 'md:w-64'
        )}
      >
        {/* Shop Mini-Header */}
        <div
          className={cn(
            'flex items-center border-b border-slate-200/70 px-3.5 py-3.5 dark:border-slate-800/80',
            collapsed ? 'justify-center' : 'justify-between gap-2.5'
          )}
        >
          <div className={cn('flex min-w-0 items-center gap-2.5', collapsed && 'hidden')}>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-600/25">
              <Store className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="truncate text-xs font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
                  {shopName || t('common.shopNameDefault')}
                </p>
              </div>
              <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <MapPin className="h-3 w-3 shrink-0 text-emerald-600 dark:text-teal-400" />
                <span className="truncate">
                  {shopLocation || t('common.shopLocationDefault')}
                </span>
              </p>
            </div>
          </div>

          {collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              title={t('nav.expandSidebar')}
              aria-label={t('nav.expandSidebar')}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-600/25 transition hover:scale-105"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          )}

          {!collapsed && onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              title={t('nav.collapseSidebar')}
              aria-label={t('nav.collapseSidebar')}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Grouped Navigation Sections */}
        <div className="no-scrollbar flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {NAV_GROUPS.map((group) => {
            const items = NAV_ITEMS.filter((item) => item.group === group.id);
            return (
              <div key={group.id}>
                {!collapsed && (
                  <p className="mb-1.5 px-2.5 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
                    {t(group.titleKey)}
                  </p>
                )}
                <div className="space-y-1">
                  {items.map(({ id, labelKey, icon: Icon, ownerProtected }) => {
                    const isActive = activeTab === id;
                    const showLockHint = ownerProtected && !isOwner;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onTabChange(id)}
                        title={collapsed ? t(labelKey) : undefined}
                        aria-current={isActive ? 'page' : undefined}
                        className={cn(
                          'group relative flex w-full items-center rounded-xl text-xs font-semibold transition-all duration-150',
                          collapsed ? 'justify-center px-2 py-2.5' : 'gap-3 px-3 py-2.5',
                          isActive
                            ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-600/25 dark:from-emerald-500 dark:to-teal-500 dark:text-slate-950 dark:shadow-emerald-500/20'
                            : 'text-slate-600 hover:bg-slate-100/90 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
                        )}
                      >
                        <Icon
                          className={cn(
                            'h-4 w-4 shrink-0 transition-transform group-hover:scale-105',
                            isActive
                              ? 'text-white dark:text-slate-950'
                              : 'text-slate-400 group-hover:text-emerald-600 dark:text-slate-400 dark:group-hover:text-teal-400'
                          )}
                        />
                        {!collapsed && (
                          <span className="flex-1 truncate text-left">{t(labelKey)}</span>
                        )}
                        {!collapsed && showLockHint && (
                          <Lock
                            className={cn(
                              'h-3.5 w-3.5 shrink-0',
                              isActive
                                ? 'text-emerald-100 dark:text-slate-900'
                                : 'text-slate-400 dark:text-slate-500'
                            )}
                          />
                        )}
                        {collapsed && showLockHint && (
                          <Lock className="absolute right-1.5 top-1.5 h-2.5 w-2.5 text-amber-500" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Sidebar Footer Status */}
        <div className="border-t border-slate-200/70 p-3 dark:border-slate-800/80">
          <div
            className={cn(
              'flex items-center rounded-xl border px-2.5 py-2 text-[11px]',
              isOwner
                ? 'border-emerald-200/80 bg-emerald-50/70 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
                : 'border-slate-200/80 bg-slate-50/80 text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300',
              collapsed ? 'justify-center px-0' : 'justify-between gap-2'
            )}
          >
            <div className="flex items-center gap-2 min-w-0">
              {isOwner ? (
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-teal-400" />
              ) : (
                <User className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
              )}
              {!collapsed && (
                <span className="truncate font-bold">
                  {isOwner ? t('header.ownerModeBadge') : t('header.staffModeBadge')}
                </span>
              )}
            </div>
            {!collapsed && (
              <span className="shrink-0 rounded-md bg-white/80 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700 shadow-2xs dark:bg-slate-800 dark:text-teal-300">
                {t('common.posBadge')}
              </span>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Floating Glassmorphic Bottom Dock */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="fixed inset-x-3 bottom-3 z-30 rounded-2xl border border-slate-200/90 bg-white/90 pb-[env(safe-area-inset-bottom)] shadow-xl shadow-slate-900/10 backdrop-blur-xl dark:border-slate-800/90 dark:bg-slate-900/90 dark:shadow-black/50 md:hidden"
      >
        <div className="no-scrollbar flex items-center gap-1 overflow-x-auto px-2 py-1.5">
          {NAV_ITEMS.map(({ id, labelKey, icon: Icon, ownerProtected }) => {
            const isActive = activeTab === id;
            const showLockHint = ownerProtected && !isOwner;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTabChange(id)}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'relative flex min-w-[66px] flex-1 shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1.5 text-[10px] font-semibold transition-all',
                  isActive
                    ? 'bg-gradient-to-b from-emerald-500/15 to-teal-500/10 text-emerald-700 ring-1 ring-emerald-500/30 dark:from-emerald-500/20 dark:to-teal-500/15 dark:text-teal-300 dark:ring-emerald-500/40'
                    : 'text-slate-500 hover:bg-slate-100/70 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-200'
                )}
              >
                <div className="relative">
                  <Icon
                    className={cn(
                      'h-4 w-4 shrink-0',
                      isActive
                        ? 'text-emerald-600 dark:text-teal-400'
                        : 'text-slate-400 dark:text-slate-500'
                    )}
                  />
                  {showLockHint && (
                    <Lock className="absolute -right-2 -top-1 h-2.5 w-2.5 text-amber-500" />
                  )}
                </div>
                <span className="truncate">{t(labelKey)}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
