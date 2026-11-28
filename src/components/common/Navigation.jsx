import {
  Building2,
  FileSpreadsheet,
  Package,
  PlusCircle,
  Receipt,
  Settings,
  Tags,
  Users,
} from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useTranslation } from '../../i18n/useTranslation';

function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export const NAV_ITEMS = [
  { id: 'new-bill', labelKey: 'nav.newBill', icon: PlusCircle },
  { id: 'bills', labelKey: 'nav.bills', icon: Receipt },
  { id: 'products', labelKey: 'nav.products', icon: Package },
  { id: 'companies', labelKey: 'nav.companies', icon: Building2 },
  { id: 'categories', labelKey: 'nav.categories', icon: Tags },
  { id: 'sellers', labelKey: 'nav.sellers', icon: Users },
  { id: 'reports', labelKey: 'nav.reports', icon: FileSpreadsheet },
  { id: 'settings', labelKey: 'nav.settings', icon: Settings },
];

export default function Navigation({ activeTab, onTabChange }) {
  const { t } = useTranslation();

  return (
    <>
      {/* Desktop Top Navigation Bar */}
      <nav
        aria-label="Primary Navigation"
        className="hidden border-b border-slate-200/80 bg-white/85 backdrop-blur-sm md:block"
      >
        <div className="mx-auto w-full max-w-[1440px] px-4 py-2 sm:px-6 lg:px-8">
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
            {NAV_ITEMS.map(({ id, labelKey, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onTabChange(id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all',
                    isActive
                      ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  )}
                >
                  <Icon
                    className={cn(
                      'h-4 w-4 shrink-0',
                      isActive ? 'text-white' : 'text-slate-500'
                    )}
                  />
                  <span>{t(labelKey)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <div className="no-scrollbar flex items-center gap-1 overflow-x-auto px-2 py-1.5">
          {NAV_ITEMS.map(({ id, labelKey, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTabChange(id)}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex min-w-[68px] flex-1 shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1.5 text-[10px] font-semibold transition-colors',
                  isActive
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                )}
              >
                <Icon
                  className={cn(
                    'h-4 w-4 shrink-0',
                    isActive ? 'text-emerald-600' : 'text-slate-400'
                  )}
                />
                <span className="truncate">{t(labelKey)}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
