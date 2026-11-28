import { useEffect, useRef, useState } from 'react';
import { Package, Search, Users, X } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';

export default function OmniSearch() {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const inputRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (event) => {
      const target = event.target;
      const isEditable =
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
        setIsOpen(true);
        return;
      }

      if (event.key === '/' && !isEditable) {
        event.preventDefault();
        inputRef.current?.focus();
        setIsOpen(true);
        return;
      }

      if (event.key === 'Escape' && isOpen) {
        setIsOpen(false);
        inputRef.current?.blur();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          placeholder={t('header.searchPlaceholder')}
          aria-label={t('header.searchPlaceholder')}
          className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-16 text-xs text-slate-900 placeholder-slate-400 transition focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 sm:text-sm"
        />

        <div className="absolute right-2.5 flex items-center gap-1">
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label={t('common.reset')}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <kbd className="hidden rounded-md border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500 sm:inline-flex">
              Ctrl K
            </kbd>
          )}
        </div>
      </div>

      {isOpen && (
        <div className="absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
            <div>
              <p className="text-xs font-bold text-slate-900">{t('header.searchShellTitle')}</p>
              <p className="text-[11px] text-slate-500">{t('header.searchShellDesc')}</p>
            </div>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
              {t('common.previewReady')}
            </span>
          </div>

          <div className="mt-2.5 space-y-2">
            <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2 text-xs">
              <div className="flex items-center gap-2.5">
                <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-800">
                  PRD-0001
                </span>
                <Package className="h-3.5 w-3.5 text-slate-400" />
                <span className="font-semibold text-slate-800">{t('newBill.sampleProductName')}</span>
              </div>
              <div className="text-right text-[11px] tabular-nums text-slate-500">
                {t('newBill.lastKhareedLabel')}: <span className="font-bold text-emerald-700">₹1,416</span>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2 text-xs">
              <div className="flex items-center gap-2.5">
                <span className="rounded-md bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-800">
                  {t('nav.sellers')}
                </span>
                <Users className="h-3.5 w-3.5 text-slate-400" />
                <span className="font-semibold text-slate-800">{t('newBill.sampleSellerHint')}</span>
              </div>
              <span className="font-mono text-[11px] text-slate-500">09AABCG...</span>
            </div>
          </div>

          <p className="mt-2.5 text-[11px] text-slate-400">{t('header.searchEmptyHint')}</p>
        </div>
      )}
    </div>
  );
}
