import { useState } from 'react';
import { ListOrdered, Plus } from 'lucide-react';
import { useToast } from '../../components/ui/Toast';
import { useAppData } from '../../context/AppDataContext';
import { useSettings } from '../../context/SettingsContext';
import { useProducts } from '../../hooks/useProducts';
import { useTranslation } from '../../i18n/useTranslation';
import BillItemRow from './BillItemRow';
import QuickProductModal from './QuickProductModal';

export default function BillItemsTable({
  items = [],
  billType = 'GST',
  calculatedItems = [],
  invalidRowIds = new Set(),
  onItemChange,
  onAddItem,
  onRemoveItem,
}) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { units } = useAppData();
  const {
    activeTaxSlabs,
    allTaxSlabs,
    enableQuantityBreakdown,
    canViewKhareedRate,
  } = useSettings();
  const { products, assignDefaultTaxRate } = useProducts();

  const [quickProductModal, setQuickProductModal] = useState({
    isOpen: false,
    targetRowId: null,
    initialName: '',
  });

  const handleOpenQuickProduct = (rowId, initialName = '') => {
    setQuickProductModal({
      isOpen: true,
      targetRowId: rowId,
      initialName,
    });
  };

  const handleQuickProductCreated = (product) => {
    const targetRowId = quickProductModal.targetRowId;
    if (!targetRowId || !product) return;

    const defaultUnit = units[0]?.symbol || 'pcs';
    const rawChain =
      Array.isArray(product.pack_chain) && product.pack_chain.length > 0
        ? product.pack_chain
        : [{ unit: product.unit || defaultUnit }];
    const savedSlab =
      product.default_tax_rate !== null && product.default_tax_rate !== undefined
        ? Number(product.default_tax_rate)
        : null;

    onItemChange?.(targetRowId, {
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

  const handleAssignProductGst = async (product, rate) => {
    const result = await assignDefaultTaxRate(product.id, rate);
    if (result.ok) {
      toast.success(
        t('newBill.savedDefaultGstToast', { rate, name: product.name })
      );
    } else {
      toast.error(result.message || t('newBill.errors.saveFailed'));
    }
  };

  const calcByRowId = new Map(
    calculatedItems.map((calc) => [calc.rowId, calc])
  );

  return (
    <>
      <section className="flex min-h-[420px] flex-col justify-between rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-t-2xl border-b border-slate-100 px-5 py-4 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-teal-300">
                <ListOrdered className="h-4 w-4" />
              </div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                {t('newBill.itemsCardTitle')}
              </h3>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {t('newBill.itemsCountBadge', { count: items.length })}
            </span>
          </div>

          <div className="overflow-visible md:overflow-x-auto lg:overflow-visible">
            <table className="bill-lines w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                <tr>
                  <th className="px-3.5 py-3">{t('newBill.productCol')}</th>
                  <th className="px-2.5 py-3">{t('newBill.qtyCol')}</th>
                  <th className="px-2.5 py-3">{t('newBill.rateCol')}</th>
                  <th className="px-2.5 py-3">{t('newBill.gstCol')}</th>
                  <th className="px-3.5 py-3 text-right">{t('newBill.totalCol')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {items.map((item) => (
                  <BillItemRow
                    key={item.rowId}
                    item={item}
                    billType={billType}
                    calculatedItem={calcByRowId.get(item.rowId) || null}
                    products={products}
                    units={units}
                    activeTaxSlabs={activeTaxSlabs}
                    allTaxSlabs={allTaxSlabs}
                    enableQuantityBreakdown={enableQuantityBreakdown}
                    canViewKhareedRate={canViewKhareedRate}
                    hasRowError={invalidRowIds.has(item.rowId)}
                    canRemove={items.length > 1}
                    onChange={onItemChange}
                    onRemove={onRemoveItem}
                    onOpenQuickProduct={handleOpenQuickProduct}
                    onAssignProductGst={handleAssignProductGst}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-b-2xl border-t border-slate-100 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-950/40">
          <button
            type="button"
            onClick={onAddItem}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-emerald-400 bg-emerald-50/60 py-2.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-50 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-teal-300 dark:hover:bg-emerald-500/20"
          >
            <Plus className="h-4 w-4" />
            <span>{t('newBill.addLineItem')}</span>
          </button>
        </div>
      </section>

      <QuickProductModal
        isOpen={quickProductModal.isOpen}
        initialName={quickProductModal.initialName}
        onClose={() =>
          setQuickProductModal({
            isOpen: false,
            targetRowId: null,
            initialName: '',
          })
        }
        onCreated={handleQuickProductCreated}
      />
    </>
  );
}
