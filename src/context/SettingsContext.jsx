import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { liveQuery } from 'dexie';
import PinGateModal from '../components/auth/PinGateModal';
import { useToast } from '../components/ui/Toast';
import { SUPPORTED_LANGUAGES, useTranslation } from '../i18n/useTranslation';
import db from '../services/db';
import { DEFAULT_SETTINGS } from '../services/seedService';
import { StorageQuotaError, updateRecord } from '../services/storageService';

export const ALL_TAX_SLABS = [0, 5, 12, 18, 28];

export const DEFAULT_APP_SETTINGS = {
  ...DEFAULT_SETTINGS,
  staffCanViewKhareedRate: true,
};

function normalizeTaxSlabs(slabs) {
  if (!Array.isArray(slabs)) return [...DEFAULT_APP_SETTINGS.activeTaxSlabs];
  const valid = [...new Set(slabs.map(Number).filter((rate) => ALL_TAX_SLABS.includes(rate)))];
  valid.sort((a, b) => a - b);
  return valid.length > 0 ? valid : [...DEFAULT_APP_SETTINGS.activeTaxSlabs];
}

function normalizeSettings(raw = {}, fallbackLanguage = 'en') {
  const language = SUPPORTED_LANGUAGES.includes(raw?.language)
    ? raw.language
    : fallbackLanguage;

  return {
    id: 'default',
    language,
    activeTaxSlabs: normalizeTaxSlabs(raw?.activeTaxSlabs),
    enableQuantityBreakdown: raw?.enableQuantityBreakdown ?? true,
    enableCustomUnits: raw?.enableCustomUnits ?? true,
    enableBillPhoto: raw?.enableBillPhoto ?? true,
    enableCameraCapture: raw?.enableCameraCapture ?? true,
    enablePhotoLink: raw?.enablePhotoLink ?? true,
    enableGlobalSearch: raw?.enableGlobalSearch ?? true,
    searchShowsMrp: raw?.searchShowsMrp ?? true,
    searchShowsLastPrice: raw?.searchShowsLastPrice ?? true,
    staffCanViewKhareedRate: raw?.staffCanViewKhareedRate ?? true,
  };
}

const SettingsContext = createContext({
  settings: DEFAULT_APP_SETTINGS,
  isSettingsReady: false,
  allTaxSlabs: ALL_TAX_SLABS,
  language: 'en',
  setLanguage: () => {},
  toggleLanguage: () => {},
  activeTaxSlabs: DEFAULT_APP_SETTINGS.activeTaxSlabs,
  enableQuantityBreakdown: true,
  enableCustomUnits: true,
  enableBillPhoto: true,
  enableCameraCapture: true,
  enablePhotoLink: true,
  enableGlobalSearch: true,
  searchShowsMrp: true,
  searchShowsLastPrice: true,
  staffCanViewKhareedRate: true,
  role: 'staff',
  isOwner: false,
  isStaff: true,
  canViewKhareedRate: true,
  updateSetting: async () => false,
  updateSettings: async () => false,
  toggleSetting: async () => false,
  toggleTaxSlab: async () => false,
  requestOwnerAccess: () => false,
  lockToStaff: () => {},
});

export function SettingsProvider({ children }) {
  const {
    language: translationLanguage,
    setLanguage: setTranslationLanguage,
    t,
  } = useTranslation();
  const { toast } = useToast();

  const [settings, setSettings] = useState(() =>
    normalizeSettings({}, translationLanguage)
  );
  const [isSettingsReady, setIsSettingsReady] = useState(false);

  // Role MUST stay strictly in React memory (never localStorage or IndexedDB)
  const [role, setRole] = useState('staff');
  const [pinGate, setPinGate] = useState({
    isOpen: false,
    actionLabel: '',
  });

  const pendingActionRef = useRef(null);
  const settingsRef = useRef(settings);
  const translationLangRef = useRef(translationLanguage);
  const hasHydratedRef = useRef(false);

  settingsRef.current = settings;
  translationLangRef.current = translationLanguage;

  const persistPatch = useCallback(
    async (patch) => {
      const nextSettings = normalizeSettings(
        { ...settingsRef.current, ...patch },
        translationLangRef.current
      );
      settingsRef.current = nextSettings;
      setSettings(nextSettings);

      try {
        const existing = await db.app_settings.get('default');
        if (existing) {
          await updateRecord('app_settings', 'default', patch);
        } else {
          const now = new Date().toISOString();
          await db.app_settings.put({
            ...nextSettings,
            id: 'default',
            created_at: now,
            updated_at: now,
            synced: false,
            is_deleted: false,
          });
        }
        return true;
      } catch (error) {
        if (error instanceof StorageQuotaError) {
          toast.error(error.message);
        } else {
          toast.error(error?.message || t('settings.hydrationErrorTitle'));
        }
        return false;
      }
    },
    [t, toast]
  );

  // Subscribe to app_settings ('default') in Dexie
  useEffect(() => {
    let active = true;

    const applyStoredSettings = (stored) => {
      if (!active) return;

      if (!stored) {
        if (!hasHydratedRef.current) {
          hasHydratedRef.current = true;
          setIsSettingsReady(true);
        }
        return;
      }

      const normalized = normalizeSettings(stored, translationLangRef.current);
      settingsRef.current = normalized;
      setSettings(normalized);

      if (
        SUPPORTED_LANGUAGES.includes(normalized.language) &&
        normalized.language !== translationLangRef.current
      ) {
        setTranslationLanguage(normalized.language);
      }

      if (!hasHydratedRef.current) {
        hasHydratedRef.current = true;
        setIsSettingsReady(true);
      }
    };

    const subscription = liveQuery(() => db.app_settings.get('default')).subscribe({
      next: applyStoredSettings,
      error: () => {
        if (active && !hasHydratedRef.current) {
          hasHydratedRef.current = true;
          setIsSettingsReady(true);
        }
      },
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [setTranslationLanguage]);

  // Keep LanguageProvider changes (e.g. Header or PinLockScreen toggle) synced to app_settings
  useEffect(() => {
    if (!hasHydratedRef.current) return;
    if (
      SUPPORTED_LANGUAGES.includes(translationLanguage) &&
      translationLanguage !== settingsRef.current.language
    ) {
      void persistPatch({ language: translationLanguage });
    }
  }, [translationLanguage, persistPatch]);

  const setLanguage = useCallback(
    async (nextLang) => {
      if (!SUPPORTED_LANGUAGES.includes(nextLang)) return false;
      setTranslationLanguage(nextLang);
      return persistPatch({ language: nextLang });
    },
    [persistPatch, setTranslationLanguage]
  );

  const toggleLanguage = useCallback(() => {
    const next = translationLangRef.current === 'en' ? 'hi' : 'en';
    return setLanguage(next);
  }, [setLanguage]);

  const updateSettings = useCallback(
    async (patch) => {
      if (!patch || typeof patch !== 'object') return false;
      return persistPatch(patch);
    },
    [persistPatch]
  );

  const updateSetting = useCallback(
    async (key, value) => persistPatch({ [key]: value }),
    [persistPatch]
  );

  const toggleSetting = useCallback(
    async (key) => {
      const current = Boolean(settingsRef.current[key]);
      return persistPatch({ [key]: !current });
    },
    [persistPatch]
  );

  const toggleTaxSlab = useCallback(
    async (rate) => {
      const numericRate = Number(rate);
      if (!ALL_TAX_SLABS.includes(numericRate)) return false;

      const current = settingsRef.current.activeTaxSlabs || [];
      const exists = current.includes(numericRate);
      if (exists && current.length <= 1) {
        toast.warning(t('settings.minOneSlabError'));
        return false;
      }

      const nextSlabs = exists
        ? current.filter((item) => item !== numericRate)
        : [...current, numericRate].sort((a, b) => a - b);

      return persistPatch({ activeTaxSlabs: nextSlabs });
    },
    [persistPatch, t, toast]
  );

  const requestOwnerAccess = useCallback(
    (actionLabel, onAuthorized) => {
      if (role === 'owner') {
        onAuthorized?.();
        return true;
      }
      pendingActionRef.current = typeof onAuthorized === 'function' ? onAuthorized : null;
      setPinGate({
        isOpen: true,
        actionLabel: actionLabel || t('auth.ownerGateSubtitle'),
      });
      return false;
    },
    [role, t]
  );

  const lockToStaff = useCallback(
    ({ silent = false } = {}) => {
      pendingActionRef.current = null;
      setPinGate({ isOpen: false, actionLabel: '' });
      setRole((prev) => {
        if (prev === 'owner' && !silent) {
          toast.info(t('auth.lockedToStaff'));
        }
        return 'staff';
      });
    },
    [t, toast]
  );

  const handlePinGateClose = useCallback(() => {
    pendingActionRef.current = null;
    setPinGate({ isOpen: false, actionLabel: '' });
  }, []);

  const handlePinGateSuccess = useCallback(() => {
    setRole('owner');
    const callback = pendingActionRef.current;
    pendingActionRef.current = null;
    setPinGate({ isOpen: false, actionLabel: '' });
    toast.success(t('auth.ownerModeEnabled'));
    callback?.();
  }, [t, toast]);

  const isOwner = role === 'owner';
  const canViewKhareedRate = isOwner || Boolean(settings.staffCanViewKhareedRate);

  const value = useMemo(
    () => ({
      settings,
      isSettingsReady,
      allTaxSlabs: ALL_TAX_SLABS,
      language: settings.language,
      setLanguage,
      toggleLanguage,
      activeTaxSlabs: settings.activeTaxSlabs,
      enableQuantityBreakdown: settings.enableQuantityBreakdown,
      enableCustomUnits: settings.enableCustomUnits,
      enableBillPhoto: settings.enableBillPhoto,
      enableCameraCapture: settings.enableCameraCapture,
      enablePhotoLink: settings.enablePhotoLink,
      enableGlobalSearch: settings.enableGlobalSearch,
      searchShowsMrp: settings.searchShowsMrp,
      searchShowsLastPrice: settings.searchShowsLastPrice,
      staffCanViewKhareedRate: settings.staffCanViewKhareedRate,
      role,
      isOwner,
      isStaff: !isOwner,
      canViewKhareedRate,
      updateSetting,
      updateSettings,
      toggleSetting,
      toggleTaxSlab,
      requestOwnerAccess,
      lockToStaff,
    }),
    [
      settings,
      isSettingsReady,
      setLanguage,
      toggleLanguage,
      role,
      isOwner,
      canViewKhareedRate,
      updateSetting,
      updateSettings,
      toggleSetting,
      toggleTaxSlab,
      requestOwnerAccess,
      lockToStaff,
    ]
  );

  return (
    <SettingsContext.Provider value={value}>
      {children}
      <PinGateModal
        isOpen={pinGate.isOpen}
        actionLabel={pinGate.actionLabel}
        onClose={handlePinGateClose}
        onSuccess={handlePinGateSuccess}
      />
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  return useContext(SettingsContext);
}

export default SettingsContext;
