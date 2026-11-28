import { useRef, useState } from 'react';
import { Download, FileUp, RotateCcw, ShieldCheck } from 'lucide-react';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { useToast } from '../../components/ui/Toast';
import { useAppData } from '../../context/AppDataContext';
import { useSettings } from '../../context/SettingsContext';
import { useTranslation } from '../../i18n/useTranslation';
import { exportBackupToJson, restoreBackup, validateBackupData } from '../../services/backupService';
import {
  importScannedBills,
  validateScannedBillsPayload,
} from '../../services/scannedBillsImportService';

export default function BackupRestoreCard() {
  const { t, language } = useTranslation();
  const tx = (enText, hiText) => (language === 'hi' ? hiText : enText);
  const { requestOwnerAccess } = useSettings();
  const { refreshData } = useAppData();
  const { toast } = useToast();

  const fileRef = useRef(null);
  const scanFileRef = useRef(null);
  const [pending, setPending] = useState(null);
  const [pendingScan, setPendingScan] = useState(null);
  const [busy, setBusy] = useState(false);

  const doExport = () =>
    requestOwnerAccess(tx('Export full JSON backup', 'पूरा JSON बैकअप निकालें'), async () => {
      setBusy(true);
      try {
        await exportBackupToJson();
        toast.success(tx('Backup downloaded.', 'बैकअप डाउनलोड हो गया।'));
      } catch (error) {
        toast.error(error?.message || tx('Backup could not be exported.', 'बैकअप नहीं निकल पाया।'));
      } finally {
        setBusy(false);
      }
    });

  const chooseFile = (file) => {
    if (!file) return;
    file
      .text()
      .then((text) => {
        try {
          const payload = validateBackupData(text);
          requestOwnerAccess(tx('Restore JSON backup', 'JSON बैकअप वापस लाएँ'), () =>
            setPending(payload)
          );
        } catch {
          toast.error(
            tx(
              'Invalid backup file — your current data was NOT changed.',
              'यह सही बैकअप फाइल नहीं है — आपका मौजूदा डेटा नहीं बदला गया।'
            )
          );
        }
      })
      .catch(() => toast.error(tx('Could not read this file.', 'यह फाइल पढ़ी नहीं जा सकी।')))
      .finally(() => {
        if (fileRef.current) fileRef.current.value = '';
      });
  };

  const doRestore = async () => {
    setBusy(true);
    try {
      await restoreBackup(pending);
      await refreshData();
      setPending(null);
      toast.success(tx('Backup restored successfully.', 'बैकअप का डेटा वापस आ गया।'));
    } catch (error) {
      toast.error(
        error?.message ||
          tx(
            'Restore failed — your current data was not changed.',
            'बैकअप वापस नहीं आया — मौजूदा डेटा नहीं बदला गया।'
          )
      );
    } finally {
      setBusy(false);
    }
  };

  const chooseScanFile = (file) => {
    if (!file) return;
    file
      .text()
      .then((text) => {
        try {
          const payload = validateScannedBillsPayload(text);
          setPendingScan(payload);
        } catch (err) {
          toast.error(
            err?.message ||
              tx(
                'Invalid scanned bills JSON file.',
                'यह स्कैन किए बिल की सही JSON फाइल नहीं है।'
              )
          );
        }
      })
      .catch(() => toast.error(tx('Could not read this file.', 'यह फाइल पढ़ी नहीं जा सकी।')))
      .finally(() => {
        if (scanFileRef.current) scanFileRef.current.value = '';
      });
  };

  const doImportScanned = async () => {
    if (!pendingScan) return;
    setBusy(true);
    try {
      const result = await importScannedBills(pendingScan);
      await refreshData();
      setPendingScan(null);
      toast.success(
        tx(
          `Imported ${result.importedCount} bill(s) (${result.skippedDuplicates} duplicate skipped).`,
          `${result.importedCount} बिल जुड़ गए (${result.skippedDuplicates} डुप्लीकेट छोड़े गए)।`
        )
      );
    } catch (error) {
      toast.error(
        error?.message || tx('Could not import scanned bills.', 'स्कैन किए बिल नहीं जुड़ पाए।')
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {t('settings.backupCardTitle')}
              </h3>
              <p className="mt-0.5 max-w-xl text-xs text-slate-500 dark:text-slate-400">
                {t('settings.backupCardDesc')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => scanFileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-teal-600 bg-teal-50 px-3.5 py-2 text-xs font-bold text-teal-800 transition hover:bg-teal-100 disabled:opacity-50 dark:border-teal-500/60 dark:bg-teal-950/50 dark:text-teal-300 dark:hover:bg-teal-950"
            >
              <FileUp className="h-4 w-4" />
              {tx('Import Scanned Bills (.json)', 'स्कैन किए बिल जोड़ें (.json)')}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={doExport}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-600 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-500/70 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-950"
            >
              <Download className="h-4 w-4" />
              {t('settings.exportBackupBtn')}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-500 disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4" />
              {t('settings.restoreBackupBtn')}
            </button>
            <input
              ref={fileRef}
              hidden
              type="file"
              accept="application/json,.json"
              onChange={(e) => chooseFile(e.target.files?.[0])}
            />
            <input
              ref={scanFileRef}
              hidden
              type="file"
              accept="application/json,.json"
              onChange={(e) => chooseScanFile(e.target.files?.[0])}
            />
          </div>
        </div>
      </section>

      <ConfirmDialog
        isOpen={Boolean(pending)}
        onClose={() => setPending(null)}
        onConfirm={() => void doRestore()}
        isLoading={busy}
        variant="warning"
        title={tx('Replace all shop data?', 'दुकान का पूरा डेटा बदलें?')}
        message={tx(
          'Restore will replace the current local database with this validated backup. This cannot be undone unless you already exported another backup.',
          'यह बैकअप मौजूदा लोकल डेटा को पूरी तरह बदल देगा। पहले से निकला दूसरा बैकअप न हो तो इसे वापस नहीं किया जा सकेगा।'
        )}
        confirmLabel={tx('Restore Backup', 'बैकअप वापस लाएँ')}
      />

      <ConfirmDialog
        isOpen={Boolean(pendingScan)}
        onClose={() => setPendingScan(null)}
        onConfirm={() => void doImportScanned()}
        isLoading={busy}
        variant="primary"
        title={tx(
          `Import ${pendingScan?.bills?.length ?? 0} scanned bill(s)?`,
          `${pendingScan?.bills?.length ?? 0} स्कैन किए बिल जोड़ें?`
        )}
        message={tx(
          'New bills, suppliers, and products will be merged into your existing data. Nothing will be deleted.',
          'नए बिल, सप्लायर और सामान आपके मौजूदा डेटा में जुड़ जाएंगे। कोई पुराना डेटा नहीं हटेगा।'
        )}
        confirmLabel={tx('Import Bills', 'बिल जोड़ें')}
      />
    </>
  );
}
