import { useEffect, useMemo, useRef, useState } from 'react';
import { Package, Search, Users, X } from 'lucide-react';
import Modal from '../ui/Modal';
import { useAppData } from '../../context/AppDataContext';
import { useSettings } from '../../context/SettingsContext';
import { useTranslation } from '../../i18n/useTranslation';
import { searchProducts, searchSellers } from '../../services/searchService';
import { formatINR } from '../../utils/formatters';

export default function OmniSearch({ onSelectProduct, onSelectSeller }) {
  const { t, language } = useTranslation();
  const tx = (enText, hiText) => (language === 'hi' ? hiText : enText);
  const { products, sellers, purchaseBills } = useAppData();
  const { enableGlobalSearch, searchShowsMrp, searchShowsLastPrice, canViewKhareedRate } =
    useSettings();
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [preview, setPreview] = useState(null);
  const inputRef = useRef(null);
  const containerRef = useRef(null);

  const results = useMemo(() => {
    if (!query.trim()) return { products: [], sellers: [] };
    return {
      products: searchProducts(products, query).slice(0, 6),
      sellers: searchSellers(sellers, query).slice(0, 5),
    };
  }, [products, sellers, query]);

  useEffect(() => {
    const key = (event) => {
      const target = event.target;
      const editable =
        (target instanceof HTMLElement &&
          ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) ||
        target?.isContentEditable;
      if (
        ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') ||
        (event.key === '/' && !editable)
      ) {
        event.preventDefault();
        inputRef.current?.focus();
        setIsOpen(true);
      } else if (event.key === 'Escape') {
        setIsOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  useEffect(() => {
    const outside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', outside);
    return () => document.removeEventListener('mousedown', outside);
  }, []);

  if (!enableGlobalSearch) return null;

  const select = (kind, record) => {
    setIsOpen(false);
    if (kind === 'product' && onSelectProduct) onSelectProduct(record);
    else if (kind === 'seller' && onSelectSeller) onSelectSeller(record);
    else setPreview({ kind, record });
  };

  const productRate = (product) =>
    product.last_purchase_price ??
    product.lastPurchasePrice ??
    product.last_purchase_rate ??
    product.lastPurchaseRate;
  const productMrp = (product) => product.mrp ?? product.mrp_amount;
  const sellerBills =
    preview?.kind === 'seller'
      ? purchaseBills.filter(
          (bill) => bill.seller_id === preview.record.id && bill.is_deleted !== true
        )
      : [];

  return (
    <>
      <div ref={containerRef} className="relative w-full">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
          <input
            ref={inputRef}
            value={query}
            onFocus={() => setIsOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
            placeholder={t('header.searchPlaceholder')}
            aria-label={t('header.searchPlaceholder')}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-16 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900 sm:text-sm"
          />
          <div className="absolute right-2.5">
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  inputRef.current?.focus();
                }}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <kbd className="hidden rounded-md border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 sm:inline-flex">
                Ctrl K
              </kbd>
            )}
          </div>
        </div>

        {isOpen && (
          <div className="absolute left-0 right-0 top-full z-40 mt-2 max-h-[65vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/50">
            <div className="border-b border-slate-100 pb-2 dark:border-slate-800">
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                {t('header.searchShellTitle')}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {t('header.searchShellDesc')}
              </p>
            </div>
            {!query.trim() ? (
              <p className="p-5 text-center text-xs text-slate-400 dark:text-slate-500">
                {t('header.searchEmptyHint')}
              </p>
            ) : results.products.length + results.sellers.length === 0 ? (
              <p className="p-5 text-center text-xs text-slate-500 dark:text-slate-400">
                {tx('No matching product or supplier.', 'कोई मिलता सामान या सप्लायर नहीं मिला।')}
              </p>
            ) : (
              <div className="mt-2 space-y-1">
                {results.products.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => select('product', product)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-emerald-50 dark:hover:bg-emerald-500/10"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="shrink-0 rounded-md bg-emerald-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                        {product.product_id || 'PRODUCT'}
                      </span>
                      <Package className="h-4 w-4 shrink-0 text-slate-400" />
                      <span className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                        {product.name}
                      </span>
                    </div>
                    <div className="shrink-0 text-right text-[10px] text-slate-500 dark:text-slate-400">
                      {searchShowsLastPrice && canViewKhareedRate && (
                        <div>
                          {tx('Khareed', 'खरीद')}:{' '}
                          <strong className="text-emerald-700 dark:text-teal-300">
                            {formatINR(productRate(product))}
                          </strong>
                        </div>
                      )}
                      {searchShowsMrp && (
                        <div>
                          MRP:{' '}
                          <strong className="dark:text-slate-200">
                            {formatINR(productMrp(product))}
                          </strong>
                        </div>
                      )}
                    </div>
                  </button>
                ))}
                {results.sellers.map((seller) => (
                  <button
                    key={seller.id}
                    type="button"
                    onClick={() => select('seller', seller)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-blue-50 dark:hover:bg-blue-500/10"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="rounded-md bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-800 dark:bg-blue-500/20 dark:text-blue-300">
                        {tx('SELLER', 'सप्लायर')}
                      </span>
                      <Users className="h-4 w-4 shrink-0 text-slate-400" />
                      <span className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                        {seller.name}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-slate-500 dark:text-slate-400">
                      {seller.gstin || seller.phone || '—'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <Modal
        isOpen={Boolean(preview)}
        onClose={() => setPreview(null)}
        title={preview?.record?.name}
        subtitle={
          preview?.kind === 'product'
            ? preview?.record?.product_id
            : tx('Supplier quick preview', 'सप्लायर की झलक')
        }
      >
        <div className="grid gap-3 rounded-2xl bg-slate-50 p-4 dark:bg-slate-950/70 sm:grid-cols-2">
          {preview?.kind === 'product' ? (
            <>
              <div>
                <p className="text-[10px] font-bold uppercase text-slate-400">
                  {tx('Last Khareed Rate', 'आखिरी खरीद रेट')}
                </p>
                <p className="text-lg font-black text-emerald-700 dark:text-teal-300">
                  {searchShowsLastPrice && canViewKhareedRate
                    ? formatINR(productRate(preview.record))
                    : '••••••'}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase text-slate-400">MRP</p>
                <p className="text-lg font-black text-slate-800 dark:text-slate-100">
                  {searchShowsMrp ? formatINR(productMrp(preview.record)) : '—'}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {tx('Aliases', 'दूसरे नाम')}: {(preview.record.aliases || []).join(', ') || '—'}
                </p>
              </div>
            </>
          ) : (
            <>
              <div>
                <p className="text-[10px] font-bold uppercase text-slate-400">GSTIN</p>
                <p className="font-mono text-sm text-slate-900 dark:text-slate-100">
                  {preview?.record?.gstin || '—'}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase text-slate-400">
                  {tx('Linked bills', 'जुड़े बिल')}
                </p>
                <p className="text-lg font-black text-emerald-700 dark:text-teal-300">
                  {sellerBills.length}
                </p>
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 sm:col-span-2">
                {preview?.record?.address || '—'} · {preview?.record?.phone || '—'}
              </div>
            </>
          )}
        </div>
      </Modal>
    </>
  );
}
