import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Package, Plus, Trash2, X } from 'lucide-react';
import { clsx } from 'clsx';
import { normalizeAliases } from '../../hooks/useProducts';
import { useTranslation } from '../../i18n/useTranslation';
import { searchProducts } from '../../services/searchService';
import { calculatePackChainBreakdown } from '../../services/unitService';
import { formatINR } from '../../utils/formatters';

export default function BillItemRow({
  item,
  billType = 'GST',
  calculatedItem = null,
  products = [],
  units = [],
  activeTaxSlabs = [0, 5, 18],
  allTaxSlabs = [0, 5, 12, 18, 28],
  enableQuantityBreakdown = true,
  canViewKhareedRate = true,
  hasRowError = false,
  canRemove = true,
  onChange,
  onRemove,
  onOpenQuickProduct,
  onAssignProductGst,
}) {
  const { t } = useTranslation();

  const [searchQuery, setSearchQuery] = useState(item.productName || '');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [showAssignGstSelect, setShowAssignGstSelect] = useState(false);

  const pickerRef = useRef(null);
  const popoverRef = useRef(null);
  const breakdownTriggerRef = useRef(null);

  useEffect(() => {
    setSearchQuery(item.productName || '');
  }, [item.productId, item.productName]);

  // Close product dropdown or pack popover on outside click / Esc
  useEffect(() => {
    const handlePointerDown = (event) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
      if (
        popoverRef.current &&
        !popoverRef.current.contains(event.target) &&
        !breakdownTriggerRef.current?.contains(event.target)
      ) {
        setShowBreakdown(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsDropdownOpen(false);
        setShowBreakdown(false);
        setShowAssignGstSelect(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === item.productId) || null,
    [products, item.productId]
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim();
    if (!q || (selectedProduct && q === selectedProduct.name)) {
      return products.slice(0, 12);
    }
    return searchProducts(products, q).slice(0, 15);
  }, [products, searchQuery, selectedProduct]);

  const effectiveNetRate = useMemo(() => {
    if (calculatedItem && Number.isFinite(calculatedItem.netRate)) {
      return Number(calculatedItem.netRate);
    }
    return Number(item.netRate) || 0;
  }, [calculatedItem, item.netRate]);

  const packBreakdownRows = useMemo(() => {
    const qty = Number(item.qty);
    const chain = Array.isArray(item.packChain) && item.packChain.length
      ? item.packChain
      : [{ unit: item.unitSymbol || units[0]?.symbol || 'pcs' }];
    if (!Number.isFinite(qty) || qty <= 0) return [];

    const validChain = chain.filter((level, idx) => {
      if (!level?.unit) return false;
      if (idx === 0) return true;
      const ratio = Number(level.conversionRatio);
      return Number.isFinite(ratio) && ratio > 0;
    });
    if (validChain.length === 0) return [];

    const hasRate = effectiveNetRate > 0;
    try {
      const rows = calculatePackChainBreakdown({
        qty,
        netRate: hasRate ? effectiveNetRate : 1,
        chain: validChain,
      });
      return hasRate
        ? rows
        : rows.map((row) => ({ ...row, costPerUnit: 0 }));
    } catch {
      return [];
    }
  }, [item.qty, item.packChain, item.unitSymbol, units, effectiveNetRate]);

  const gstSlabOptions = useMemo(() => {
    const set = new Set(activeTaxSlabs);
    if (item.taxRate !== null && item.taxRate !== undefined && item.taxRate !== '') {
      const numeric = Number(item.taxRate);
      if (allTaxSlabs.includes(numeric)) set.add(numeric);
    }
    return [...set].sort((a, b) => a - b);
  }, [activeTaxSlabs, allTaxSlabs, item.taxRate]);

  const handleSelectProduct = (product) => {
    const defaultUnit = units[0]?.symbol || 'pcs';
    const rawChain =
      Array.isArray(product.pack_chain) && product.pack_chain.length > 0
        ? product.pack_chain
        : product.unit &&
          product.base_unit &&
          (product.unit !== product.base_unit || Number(product.conversion_ratio) > 1)
        ? [
            { unit: product.unit },
            {
              unit: product.base_unit,
              conversionRatio: Number(product.conversion_ratio) || 1,
            },
          ]
        : [{ unit: product.unit || defaultUnit }];

    const savedSlab =
      product.default_tax_rate !== null && product.default_tax_rate !== undefined
        ? Number(product.default_tax_rate)
        : null;

    setSearchQuery(product.name);
    setIsDropdownOpen(false);

    onChange?.(item.rowId, {
      productId: product.id,
      productCode: product.product_id,
      productName: product.name,
      lastPurchasePrice: Number(product.last_purchase_price || 0),
      mrp: Number(product.mrp || 0),
      savedTaxRate: savedSlab,
      unitSymbol: rawChain[0].unit,
      packChain: rawChain,
      taxRate: savedSlab,
    });
  };

  const handlePurchaseUnitChange = (nextUnit) => {
    const currentChain = Array.isArray(item.packChain) && item.packChain.length
      ? item.packChain
      : [{ unit: nextUnit }];
    const updatedChain = [
      { ...currentChain[0], unit: nextUnit },
      ...currentChain.slice(1),
    ];
    onChange?.(item.rowId, {
      unitSymbol: nextUnit,
      packChain: updatedChain,
    });
  };

  const handleAddPackLevel = () => {
    const currentChain = Array.isArray(item.packChain) && item.packChain.length
      ? item.packChain
      : [{ unit: item.unitSymbol || units[0]?.symbol || 'pcs' }];
    const lastUnit = currentChain[currentChain.length - 1]?.unit;
    const nextUnit =
      units.find((u) => u.symbol !== lastUnit)?.symbol || units[0]?.symbol || 'pcs';
    onChange?.(item.rowId, {
      packChain: [...currentChain, { unit: nextUnit, conversionRatio: 1 }],
    });
  };

  const handleUpdatePackLevel = (index, patch) => {
    const currentChain = Array.isArray(item.packChain) ? item.packChain : [];
    const updated = currentChain.map((lvl, idx) =>
      idx === index ? { ...lvl, ...patch } : lvl
    );
    onChange?.(item.rowId, { packChain: updated });
  };

  const handleRemovePackLevel = (index) => {
    if (index === 0) return;
    const currentChain = Array.isArray(item.packChain) ? item.packChain : [];
    onChange?.(item.rowId, {
      packChain: currentChain.filter((_, idx) => idx !== index),
    });
  };

  const handleSwitchMode = (nextMode) => {
    if (nextMode === item.inputMode) return;
    if (nextMode === 'FINAL_AMOUNT') {
      const prefill =
        item.enteredAmount !== '' && item.enteredAmount !== undefined
          ? item.enteredAmount
          : calculatedItem?.lineTotal
          ? String(calculatedItem.lineTotal)
          : '';
      onChange?.(item.rowId, {
        inputMode: 'FINAL_AMOUNT',
        enteredAmount: prefill,
      });
    } else {
      const prefill =
        item.netRate !== '' && item.netRate !== undefined
          ? item.netRate
          : effectiveNetRate > 0
          ? String(effectiveNetRate)
          : '';
      onChange?.(item.rowId, {
        inputMode: 'NET_RATE',
        netRate: prefill,
      });
    }
  };

  const handleAssignGstFromRow = async (slab) => {
    if (!selectedProduct) return;
    const numericRate = Number(slab);
    await onAssignProductGst?.(selectedProduct, numericRate);
    setShowAssignGstSelect(false);
    onChange?.(item.rowId, {
      savedTaxRate: numericRate,
      taxRate: billType === 'GST' ? numericRate : item.taxRate,
    });
  };

  const lineTotalValue = calculatedItem?.lineTotal ?? 0;
  const missingGstInGstMode =
    billType === 'GST' &&
    item.productId &&
    (item.taxRate === null || item.taxRate === undefined || item.taxRate === '');
  const canSaveDefaultGst =
    billType === 'GST' &&
    selectedProduct &&
    item.taxRate !== null &&
    item.taxRate !== undefined &&
    item.taxRate !== '' &&
    Number(item.taxRate) !== Number(item.savedTaxRate ?? -1);

  return (
    <>
    <tr
      className={clsx(
        'align-top transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40',
        hasRowError && 'bg-red-50/40 dark:bg-red-500/10'
      )}
    >
      {/* Product Search & Metadata */}
      <td data-label={t('newBill.productCol')} className="px-3.5 py-3.5">
        <div ref={pickerRef} className="relative">
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setIsDropdownOpen(true)}
              onChange={(e) => {
                const value = e.target.value;
                setSearchQuery(value);
                setIsDropdownOpen(true);
                if (selectedProduct && value !== selectedProduct.name) {
                  onChange?.(item.rowId, {
                    productId: '',
                    productCode: '',
                    productName: '',
                    savedTaxRate: null,
                  });
                }
              }}
              placeholder={t('newBill.productSearchPlaceholder')}
              className={clsx(
                'w-full min-w-[165px] rounded-xl border bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-1 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:bg-slate-900',
                hasRowError && !item.productId
                  ? 'border-red-500 focus:ring-red-500'
                  : 'border-slate-300 focus:border-emerald-500 focus:ring-emerald-500 dark:border-slate-700'
              )}
            />
            <button
              type="button"
              onClick={() => onOpenQuickProduct?.(item.rowId, searchQuery.trim())}
              className="shrink-0 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-teal-300 dark:hover:bg-emerald-500/25"
            >
              {t('newBill.addQuickProduct')}
            </button>
          </div>

          {isDropdownOpen && (
            <div className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/50">
              {searchResults.length === 0 ? (
                <div className="p-3 text-center">
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    {t('newBill.noProductMatch')}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setIsDropdownOpen(false);
                      onOpenQuickProduct?.(item.rowId, searchQuery.trim());
                    }}
                    className="mt-2 inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-500"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{t('newBill.addQuickProduct')}</span>
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {searchResults.map((product) => {
                    const aliases = normalizeAliases(product.aliases);
                    return (
                      <li key={product.id}>
                        <button
                          type="button"
                          onClick={() => handleSelectProduct(product)}
                          className="flex w-full items-start justify-between gap-2 px-3 py-2 text-left transition hover:bg-emerald-50/60 dark:hover:bg-emerald-500/10"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                                {product.product_id}
                              </span>
                              <span className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                                {product.name}
                              </span>
                            </div>
                            {aliases.length > 0 && (
                              <p className="mt-0.5 truncate text-[10px] text-slate-400 dark:text-slate-500">
                                {t('newBill.aliasMatchLabel')}: {aliases.join(', ')}
                              </p>
                            )}
                          </div>
                          <div className="shrink-0 text-right text-[10px] tabular-nums">
                            {canViewKhareedRate && (
                              <div className="font-bold text-emerald-700 dark:text-teal-300">
                                {formatINR(product.last_purchase_price || 0)}
                              </div>
                            )}
                            <div className="text-slate-500 dark:text-slate-400">
                              {t('newBill.mrpLabel')}: {formatINR(product.mrp || 0)}
                            </div>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                  <li className="bg-slate-50 p-1.5 dark:bg-slate-950/60">
                    <button
                      type="button"
                      onClick={() => {
                        setIsDropdownOpen(false);
                        onOpenQuickProduct?.(item.rowId, searchQuery.trim());
                      }}
                      className="flex w-full items-center justify-center gap-1 rounded-lg border border-dashed border-emerald-400 bg-white py-1.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-50 dark:border-emerald-500/40 dark:bg-slate-900 dark:text-teal-300 dark:hover:bg-emerald-500/10"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{t('newBill.addQuickProduct')}</span>
                    </button>
                  </li>
                </ul>
              )}
            </div>
          )}
        </div>

        {selectedProduct && (
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
            <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 font-mono font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
              {selectedProduct.product_id}
            </span>
            {canViewKhareedRate && (
              <>
                <span className="text-slate-500 dark:text-slate-400">
                  {t('newBill.lastKhareedLabel')}:{' '}
                  <strong className="tabular-nums text-emerald-700 dark:text-teal-300">
                    {formatINR(item.lastPurchasePrice || 0)}
                  </strong>
                </span>
                <span className="text-slate-400 dark:text-slate-600">•</span>
              </>
            )}
            <span className="text-slate-500 dark:text-slate-400">
              {t('newBill.mrpLabel')}:{' '}
              <strong className="tabular-nums text-slate-700 dark:text-slate-200">
                {formatINR(item.mrp || 0)}
              </strong>
            </span>
          </div>
        )}
      </td>

      {/* Quantity + Unit + [📦] Multi-Level Breakdown Drawer Trigger */}
      <td data-label={t('newBill.qtyCol')} className="px-2.5 py-3.5">
        <div className="flex items-center gap-1">
          <input
            type="number"
            min="0.001"
            step="any"
            value={item.qty}
            onChange={(e) => onChange?.(item.rowId, { qty: e.target.value })}
            className="w-14 rounded-lg border border-slate-300 bg-slate-50 px-1.5 py-1.5 text-right text-xs font-semibold tabular-nums text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 dark:focus:bg-slate-900"
          />
          <select
            value={item.unitSymbol}
            onChange={(e) => handlePurchaseUnitChange(e.target.value)}
            className="rounded-lg border border-slate-300 bg-slate-50 px-1.5 py-1.5 text-xs font-medium text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 dark:focus:bg-slate-900"
          >
            {units.map((u) => (
              <option key={u.id} value={u.symbol}>
                {u.symbol}
              </option>
            ))}
          </select>

          {enableQuantityBreakdown && (
            <button
              ref={breakdownTriggerRef}
              type="button"
              onClick={() => setShowBreakdown((prev) => !prev)}
              title={t('newBill.qtyBreakdown')}
              aria-label={t('newBill.qtyBreakdown')}
              aria-expanded={showBreakdown}
              className={clsx(
                'rounded-lg border px-2 py-1.5 text-xs transition',
                showBreakdown
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-700 ring-2 ring-emerald-500/20 dark:border-emerald-500/50 dark:bg-emerald-500/20 dark:text-teal-300'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              )}
            >
              <Package className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </td>

      {/* Net Rate / Final Amount Mode */}
      <td data-label={t('newBill.rateCol')} className="px-2.5 py-3.5">
        <div className="flex flex-col gap-1.5">
          <div className="inline-flex w-fit rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[10px] dark:border-slate-700/80 dark:bg-slate-950/70">
            <button
              type="button"
              onClick={() => handleSwitchMode('NET_RATE')}
              className={clsx(
                'rounded-md px-2 py-0.5 transition',
                item.inputMode !== 'FINAL_AMOUNT'
                  ? 'bg-white font-bold text-emerald-700 shadow-xs dark:bg-emerald-500/20 dark:text-emerald-300'
                  : 'font-medium text-slate-500 dark:text-slate-400'
              )}
            >
              {t('newBill.entryModeNet')}
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode('FINAL_AMOUNT')}
              className={clsx(
                'rounded-md px-2 py-0.5 transition',
                item.inputMode === 'FINAL_AMOUNT'
                  ? 'bg-white font-bold text-emerald-700 shadow-xs dark:bg-emerald-500/20 dark:text-emerald-300'
                  : 'font-medium text-slate-500 dark:text-slate-400'
              )}
            >
              {t('newBill.entryModeFinal')}
            </button>
          </div>

          <input
            type="number"
            min="0"
            step="0.01"
            value={
              item.inputMode === 'FINAL_AMOUNT'
                ? item.enteredAmount
                : item.netRate
            }
            onChange={(e) => {
              const val = e.target.value;
              onChange?.(
                item.rowId,
                item.inputMode === 'FINAL_AMOUNT'
                  ? { enteredAmount: val }
                  : { netRate: val }
              );
            }}
            placeholder="0.00"
            className="w-24 rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 text-right text-xs font-semibold tabular-nums text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 dark:focus:bg-slate-900"
          />

          {item.inputMode === 'FINAL_AMOUNT' && (
            <div className="space-y-1">
              {billType === 'GST' && (
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={Boolean(item.gstIncluded)}
                    onChange={(e) =>
                      onChange?.(item.rowId, { gstIncluded: e.target.checked })
                    }
                    className="h-3 w-3 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 dark:border-slate-600 dark:bg-slate-900"
                  />
                  <span>{t('newBill.gstIncludedTag')}</span>
                </label>
              )}
              <p className="text-[10px] tabular-nums text-slate-500 dark:text-slate-400">
                {t('newBill.derivedNetRate', {
                  rate: formatINR(effectiveNetRate),
                  unit: item.unitSymbol,
                })}
              </p>
            </div>
          )}
        </div>
      </td>

      {/* GST % (GST Mode vs Cash Mode inline slab assignment) */}
      <td data-label={t('newBill.gstCol')} className="px-3 py-3.5">
        {billType === 'GST' ? (
          <div className="flex flex-col gap-1">
            <select
              value={
                item.taxRate === null || item.taxRate === undefined
                  ? ''
                  : String(item.taxRate)
              }
              onChange={(e) => {
                const raw = e.target.value;
                onChange?.(item.rowId, {
                  taxRate: raw === '' ? null : Number(raw),
                });
              }}
              className={clsx(
                'rounded-lg border px-2 py-1.5 text-xs font-semibold tabular-nums focus:outline-none',
                missingGstInGstMode
                  ? 'border-amber-400 bg-amber-50 text-amber-900 dark:border-amber-500/50 dark:bg-amber-500/15 dark:text-amber-300'
                  : 'border-slate-300 bg-slate-50 text-slate-800 focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 dark:focus:bg-slate-900'
              )}
            >
              <option value="">{t('newBill.selectGstPrompt')}</option>
              {gstSlabOptions.map((slab) => (
                <option key={slab} value={String(slab)}>
                  {slab}%
                </option>
              ))}
            </select>

            {canSaveDefaultGst && (
              <button
                type="button"
                onClick={() => void handleAssignGstFromRow(item.taxRate)}
                className="inline-flex items-center gap-1 text-left text-[10px] font-bold text-emerald-700 hover:underline dark:text-teal-300"
              >
                <Check className="h-3 w-3" />
                <span>{t('newBill.saveDefaultGst')}</span>
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-start gap-1">
            <span
              className={clsx(
                'rounded-md px-2 py-0.5 text-[11px] font-semibold tabular-nums',
                item.savedTaxRate !== null && item.savedTaxRate !== undefined
                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                  : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
              )}
            >
              {item.savedTaxRate !== null && item.savedTaxRate !== undefined
                ? `${item.savedTaxRate}% ${t('newBill.gstInclShort')}`
                : t('newBill.gstUnassigned')}
            </span>

            {selectedProduct &&
              (showAssignGstSelect ? (
                <select
                  autoFocus
                  value=""
                  onBlur={() => setShowAssignGstSelect(false)}
                  onChange={(e) => {
                    if (e.target.value !== '') {
                      void handleAssignGstFromRow(Number(e.target.value));
                    }
                  }}
                  className="rounded-lg border border-emerald-300 bg-white px-1.5 py-1 text-[11px] font-semibold text-slate-800 focus:outline-none dark:border-emerald-500/40 dark:bg-slate-900 dark:text-slate-100"
                >
                  <option value="">{t('newBill.selectGstPrompt')}</option>
                  {activeTaxSlabs.map((slab) => (
                    <option key={slab} value={String(slab)}>
                      {slab}%
                    </option>
                  ))}
                </select>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowAssignGstSelect(true)}
                  className="text-[10px] font-bold text-emerald-700 hover:underline dark:text-teal-300"
                >
                  {t('newBill.assignGstRate')}
                </button>
              ))}
          </div>
        )}
      </td>

      {/* Line Total & Remove */}
      <td data-label={t('newBill.totalCol')} className="px-3.5 py-3.5 text-right">
        <div className="flex items-center justify-end gap-1.5">
          <span className="text-xs font-bold tabular-nums text-slate-900 dark:text-slate-100 sm:text-sm">
            {formatINR(lineTotalValue)}
          </span>
          <button
            type="button"
            disabled={!canRemove}
            onClick={() => onRemove?.(item.rowId)}
            aria-label={t('common.delete')}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-30 dark:hover:bg-red-500/15 dark:hover:text-red-400"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </td>
    </tr>

    {enableQuantityBreakdown && showBreakdown && (
      <tr className="bg-emerald-50/45 dark:bg-slate-950/80">
        <td colSpan={5} className="px-4 py-3">
          <div
            ref={popoverRef}
            className="rounded-2xl border border-emerald-200/80 bg-white p-4 text-xs shadow-sm dark:border-emerald-500/30 dark:bg-slate-900"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-emerald-600 dark:text-teal-300" />
                <p className="font-bold text-slate-900 dark:text-slate-100">
                  {t('newBill.packBreakdownTitle')}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleAddPackLevel}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-teal-300 dark:hover:bg-emerald-500/25"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{t('newBill.addPackLevel')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowBreakdown(false)}
                  aria-label={t('common.cancel')}
                  className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                {(item.packChain || [{ unit: item.unitSymbol }]).map((lvl, idx, arr) => {
                  const parentUnit = idx > 0 ? arr[idx - 1]?.unit : null;
                  return (
                    <div
                      key={`${idx}-${lvl.unit}`}
                      className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950/70"
                    >
                      {idx === 0 ? (
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          1 {lvl.unit}
                        </span>
                      ) : (
                        <>
                          <span className="text-slate-500 dark:text-slate-400">
                            1 {parentUnit} =
                          </span>
                          <input
                            type="number"
                            min="0.001"
                            step="any"
                            value={lvl.conversionRatio ?? 1}
                            onChange={(e) =>
                              handleUpdatePackLevel(idx, {
                                conversionRatio: e.target.value,
                              })
                            }
                            className="w-20 rounded-lg border border-slate-300 bg-white px-2 py-1 text-right font-semibold tabular-nums text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                          />
                          <select
                            value={lvl.unit}
                            onChange={(e) =>
                              handleUpdatePackLevel(idx, { unit: e.target.value })
                            }
                            className="rounded-lg border border-slate-300 bg-white px-2 py-1 font-medium text-slate-800 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                          >
                            {units.map((u) => (
                              <option key={u.id} value={u.symbol}>
                                {u.symbol}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => handleRemovePackLevel(idx)}
                            aria-label={t('newBill.removePackLevel')}
                            className="ml-auto rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/15 dark:hover:text-red-400"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              {packBreakdownRows.length > 0 && (
                <div className="space-y-1.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60">
                  {packBreakdownRows.map((row) => (
                    <div
                      key={row.unit}
                      className="flex items-center justify-between border-b border-slate-100 pb-1.5 last:border-b-0 last:pb-0 tabular-nums dark:border-slate-800/80"
                    >
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {row.quantity} {row.unit}
                      </span>
                      <span className="font-bold text-emerald-700 dark:text-teal-300">
                        {formatINR(row.costPerUnit)}/{row.unit}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </td>
      </tr>
    )}
    </>
  );
}
