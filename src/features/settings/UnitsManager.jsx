import { useMemo, useState } from 'react';
import { AlertCircle, ArrowRightLeft, Plus, Ruler, Trash2 } from 'lucide-react';
import { clsx } from 'clsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Modal from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';
import { useSettings } from '../../context/SettingsContext';
import { useUnits } from '../../hooks/useUnits';
import { useTranslation } from '../../i18n/useTranslation';

export default function UnitsManager() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { requestOwnerAccess } = useSettings();
  const { units, isSaving, getUnitUsage, addUnit, deleteUnit } = useUnits();

  const [name, setName] = useState('');
  const [symbol, setSymbol] = useState('');
  const [formError, setFormError] = useState('');

  // Pending delete flow state
  const [confirmDeleteUnit, setConfirmDeleteUnit] = useState(null);
  const [reassignTarget, setReassignTarget] = useState(null);
  const [replacementSymbol, setReplacementSymbol] = useState('');
  const [reassignError, setReassignError] = useState('');

  const replacementOptions = useMemo(() => {
    if (!reassignTarget) return [];
    return units.filter((u) => u.id !== reassignTarget.id);
  }, [reassignTarget, units]);

  const mapUnitError = (result) => {
    switch (result?.errorCode) {
      case 'nameRequired':
        return t('units.errors.nameRequired');
      case 'symbolRequired':
        return t('units.errors.symbolRequired');
      case 'symbolInvalid':
        return t('units.errors.symbolInvalid');
      case 'duplicateSymbol':
        return t('units.errors.duplicateSymbol', { symbol: result.symbol || '' });
      case 'lastUnitBlocked':
        return t('units.errors.lastUnitBlocked');
      case 'replacementRequired':
        return t('units.errors.replacementRequired');
      default:
        return result?.message || t('ui.confirmDefaultMessage');
    }
  };

  const executeAddUnit = async (draftName, draftSymbol) => {
    const result = await addUnit({ name: draftName, symbol: draftSymbol });
    if (!result.ok) {
      setFormError(mapUnitError(result));
      return;
    }

    setName('');
    setSymbol('');
    setFormError('');
    toast.success(
      result.reactivated
        ? t('units.reactivatedSuccess', {
            name: result.unit.name,
            symbol: result.unit.symbol,
          })
        : t('units.addedSuccess', {
            name: result.unit.name,
            symbol: result.unit.symbol,
          })
    );
  };

  const handleAddSubmit = (event) => {
    event.preventDefault();
    if (isSaving) return;

    const trimmedName = name.trim();
    const trimmedSymbol = symbol.trim().toLowerCase();
    if (!trimmedName) {
      setFormError(t('units.errors.nameRequired'));
      return;
    }
    if (!trimmedSymbol) {
      setFormError(t('units.errors.symbolRequired'));
      return;
    }
    if (!/^[a-z0-9_-]{1,12}$/.test(trimmedSymbol)) {
      setFormError(t('units.errors.symbolInvalid'));
      return;
    }

    setFormError('');
    requestOwnerAccess(t('units.addUnitAction'), () => {
      void executeAddUnit(trimmedName, trimmedSymbol);
    });
  };

  const openDeleteFlow = (unit) => {
    if (units.length <= 1) {
      toast.warning(t('units.errors.lastUnitBlocked'));
      return;
    }

    const usage = getUnitUsage(unit.symbol);
    if (usage.count > 0) {
      const others = units.filter((item) => item.id !== unit.id);
      setReassignTarget({ unit, usageCount: usage.count });
      setReplacementSymbol(others[0]?.symbol || '');
      setReassignError('');
      return;
    }

    setConfirmDeleteUnit(unit);
  };

  const handleDeleteClick = (unit) => {
    if (isSaving) return;
    requestOwnerAccess(
      t('units.deleteUnitAction', { symbol: unit.symbol }),
      () => openDeleteFlow(unit)
    );
  };

  const handleConfirmUnusedDelete = async () => {
    if (!confirmDeleteUnit || isSaving) return;
    const target = confirmDeleteUnit;
    const result = await deleteUnit({ unitId: target.id });
    if (!result.ok) {
      toast.error(mapUnitError(result));
      return;
    }
    setConfirmDeleteUnit(null);
    toast.success(t('units.deletedSuccess', { symbol: target.symbol }));
  };

  const handleConfirmReassignDelete = async (event) => {
    event.preventDefault();
    if (!reassignTarget || isSaving) return;
    if (!replacementSymbol) {
      setReassignError(t('units.errors.replacementRequired'));
      return;
    }

    const { unit } = reassignTarget;
    const result = await deleteUnit({
      unitId: unit.id,
      replacementSymbol,
    });

    if (!result.ok) {
      setReassignError(mapUnitError(result));
      return;
    }

    setReassignTarget(null);
    setReplacementSymbol('');
    setReassignError('');
    toast.success(
      t('units.reassignedDeletedSuccess', {
        count: result.reassignedCount,
        replacement: replacementSymbol,
        symbol: unit.symbol,
      })
    );
  };

  return (
    <div className="mt-4 space-y-4 border-t border-slate-100 pt-4 dark:border-slate-800">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Ruler className="h-4 w-4 text-emerald-600 dark:text-teal-400" />
          <div>
            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 sm:text-sm">
              {t('units.sectionTitle')}
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {t('units.sectionDesc')}
            </p>
          </div>
        </div>
        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-teal-300">
          {t('units.unitCountBadge', { count: units.length })}
        </span>
      </div>

      {/* Add New Unit Form */}
      <form
        onSubmit={handleAddSubmit}
        className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60"
        noValidate
      >
        <p className="mb-2.5 text-xs font-bold text-slate-700 dark:text-slate-200">
          {t('units.addTitle')}
        </p>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 sm:items-end">
          <div className="sm:col-span-5">
            <label
              htmlFor="unit-name-input"
              className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300"
            >
              {t('units.nameLabel')}
            </label>
            <input
              id="unit-name-input"
              type="text"
              value={name}
              maxLength={30}
              disabled={isSaving}
              onChange={(event) => {
                setName(event.target.value);
                if (formError) setFormError('');
              }}
              placeholder={t('units.namePlaceholder')}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder-slate-500"
            />
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor="unit-symbol-input"
              className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300"
            >
              {t('units.symbolLabel')}
            </label>
            <input
              id="unit-symbol-input"
              type="text"
              value={symbol}
              maxLength={12}
              disabled={isSaving}
              onChange={(event) => {
                setSymbol(event.target.value.toLowerCase());
                if (formError) setFormError('');
              }}
              placeholder={t('units.symbolPlaceholder')}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder-slate-500"
            />
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{t('units.addBtn')}</span>
            </button>
          </div>
        </div>

        {formError && (
          <div
            role="alert"
            className="mt-2.5 flex items-center gap-1.5 text-[11px] font-medium text-red-600 dark:text-red-400"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{formError}</span>
          </div>
        )}
      </form>

      {/* Active Units Grid (Uniform Delete for Starter & Custom) */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
        {units.map((unit) => {
          const usage = getUnitUsage(unit.symbol);
          return (
            <div
              key={unit.id}
              className="flex items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-slate-700"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-emerald-100 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                    {unit.symbol}
                  </span>
                  <span className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                    {unit.name}
                  </span>
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <span
                    className={clsx(
                      'rounded px-1.5 py-0.5 text-[10px] font-semibold',
                      unit.is_system
                        ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        : 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                    )}
                  >
                    {unit.is_system ? t('units.starterBadge') : t('units.customBadge')}
                  </span>
                  <span>
                    {usage.count > 0
                      ? t('units.usedByProducts', { count: usage.count })
                      : t('units.unusedLabel')}
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={isSaving}
                onClick={() => handleDeleteClick(unit)}
                aria-label={`${t('units.deleteBtn')} ${unit.name}`}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 focus:outline-none focus:ring-2 focus:ring-red-500/30 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-red-500/40 dark:hover:bg-red-500/15 dark:hover:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{t('units.deleteBtn')}</span>
              </button>
            </div>
          );
        })}
      </div>

      {/* Unused Unit Confirm Delete */}
      <ConfirmDialog
        isOpen={Boolean(confirmDeleteUnit)}
        onClose={() => setConfirmDeleteUnit(null)}
        onConfirm={handleConfirmUnusedDelete}
        variant="danger"
        isLoading={isSaving}
        title={
          confirmDeleteUnit
            ? t('units.deleteConfirmTitle', {
                name: confirmDeleteUnit.name,
                symbol: confirmDeleteUnit.symbol,
              })
            : ''
        }
        message={
          confirmDeleteUnit
            ? t('units.deleteConfirmUnused', { symbol: confirmDeleteUnit.symbol })
            : ''
        }
        confirmLabel={t('common.delete')}
      />

      {/* In-Use Unit Reassignment Modal */}
      <Modal
        isOpen={Boolean(reassignTarget)}
        onClose={() => {
          if (isSaving) return;
          setReassignTarget(null);
          setReassignError('');
        }}
        size="md"
        closeOnBackdrop={!isSaving}
        closeOnEsc={!isSaving}
        showCloseButton={!isSaving}
        title={
          reassignTarget
            ? t('units.reassignTitle', { symbol: reassignTarget.unit.symbol })
            : ''
        }
        subtitle={
          reassignTarget
            ? t('units.reassignSubtitle', { symbol: reassignTarget.unit.symbol })
            : ''
        }
      >
        {reassignTarget && (
          <form onSubmit={handleConfirmReassignDelete} className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-500/30 dark:bg-amber-500/10">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                <ArrowRightLeft className="h-4 w-4" />
              </div>
              <div className="text-xs leading-relaxed text-amber-950 dark:text-amber-200">
                <p className="font-semibold">
                  {t('units.reassignAffectedCount', {
                    count: reassignTarget.usageCount,
                    symbol: reassignTarget.unit.symbol,
                  })}
                </p>
                <p className="mt-1 text-amber-900/90 dark:text-amber-200/80">
                  {t('units.reassignBillSnapshotNote', {
                    symbol: reassignTarget.unit.symbol,
                  })}
                </p>
              </div>
            </div>

            <div>
              <label
                htmlFor="replacement-unit-select"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                {t('units.reassignSelectLabel')}
              </label>
              <select
                id="replacement-unit-select"
                value={replacementSymbol}
                disabled={isSaving}
                onChange={(event) => {
                  setReplacementSymbol(event.target.value);
                  if (reassignError) setReassignError('');
                }}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 dark:focus:bg-slate-900"
              >
                {replacementOptions.map((option) => (
                  <option key={option.id} value={option.symbol}>
                    {option.name} ({option.symbol})
                  </option>
                ))}
              </select>
            </div>

            {reassignError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-500/40 dark:bg-red-500/15 dark:text-red-300"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                <span>{reassignError}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-3 dark:border-slate-800">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => {
                  setReassignTarget(null);
                  setReassignError('');
                }}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                disabled={isSaving || !replacementSymbol}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-red-600/20 transition hover:bg-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/40 disabled:opacity-50"
              >
                {isSaving ? t('ui.processing') : t('units.reassignAndDeleteBtn')}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
