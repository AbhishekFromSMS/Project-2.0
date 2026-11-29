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
import { sharedShopEnabled } from '../services/sharedShop';
import PinGateModal from '../components/auth/PinGateModal';
import { useToast } from '../components/ui/Toast';
import { SUPPORTED_LANGUAGES, useTranslation } from '../i18n/useTranslation';
import db from '../services/db';
import { DEFAULT_SETTINGS } from '../services/seedService';
import { StorageQuotaError, updateRecord } from '../services/storageService';

export const ALL_TAX_SLABS = [0, 5, 12, 18, 28];
export const SUPPORTED_THEMES = ['light', 'dark'];
export const THEME_STORAGE_KEY = 'spt_theme';

export const DEFAULT_SHOP_NAME =
  import.meta.env.VITE_DEFAULT_SHOP_NAME || 'ShyamBihari General Store';
export const DEFAULT_SHOP_LOCATION =
  import.meta.env.VITE_DEFAULT_SHOP_LOCATION || 'Lohta, Varanasi, UP';

const LEGACY_SHOP_NAMES = new Set([
  'shree balaji traders',
  'श्री बालाजी ट्रेडर्स',
]);
const LEGACY_SHOP_LOCATIONS = new Set([
  'varanasi, up',
  'वाराणसी, यूपी',
]);

function readInitialTheme() {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (SUPPORTED_THEMES.includes(saved)) {
      return saved;
    }
  } catch {
    // Ignore storage read restrictions
  }
  return 'light';
}

function applyThemeToDom(theme) {
  const safeTheme = theme === 'dark' ? 'dark' : 'light';
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, safeTheme);
  } catch {
    // Ignore storage write errors
  }
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', safeTheme === 'dark');
    document.documentElement.style.colorScheme = safeTheme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', safeTheme === 'dark' ? '#1c231f' : '#fffef9');
  }
}

function resolveShopIdentity(raw = {}) {
  const rawName = typeof raw?.shopName === 'string' ? raw.shopName.trim() : '';
  const rawLocation = typeof raw?.shopLocation === 'string' ? raw.shopLocation.trim() : '';

  const shopName =
    !rawName || LEGACY_SHOP_NAMES.has(rawName.toLowerCase())
      ? DEFAULT_SHOP_NAME
      : rawName;

  const shopLocation =
    !rawLocation || LEGACY_SHOP_LOCATIONS.has(rawLocation.toLowerCase())
      ? DEFAULT_SHOP_LOCATION
      : rawLocation;

  const needsMigration =
    rawName !== shopName || rawLocation !== shopLocation;

  return { shopName, shopLocation, needsMigration };
}

export const DEFAULT_APP_SETTINGS = {
  ...DEFAULT_SETTINGS,
  shopName: DEFAULT_SHOP_NAME,
  shopLocation: DEFAULT_SHOP_LOCATION,
  theme: 'light',
  staffCanViewKhareedRate: true,
};

function normalizeTaxSlabs(slabs) {
  if (!Array.isArray(slabs)) return [...DEFAULT_APP_SETTINGS.activeTaxSlabs];
  const valid = [...new Set(slabs.map(Number).filter((rate) => ALL_TAX_SLABS.includes(rate)))];
  valid.sort((a, b) => a - b);
  return valid.length > 0 ? valid : [...DEFAULT_APP_SETTINGS.activeTaxSlabs];
}

function normalizeSettings(raw = {}, fallbackLanguage = 'en', fallbackTheme = 'light') {
  const language = SUPPORTED_LANGUAGES.includes(raw?.language)
    ? raw.language
    : fallbackLanguage;
  const theme = SUPPORTED_THEMES.includes(raw?.theme) ? raw.theme : fallbackTheme;
  const { shopName, shopLocation } = resolveShopIdentity(raw);

  return {
    id: 'default',
    shopName,
    shopLocation,
    theme,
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
  shopName: DEFAULT_SHOP_NAME,
  shopLocation: DEFAULT_SHOP_LOCATION,
  theme: 'light',
  isDark: false,
  setTheme: async () => false,
  toggleTheme: async () => false,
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

  const initialThemeRef = useRef(readInitialTheme());
  const [settings, setSettings] = useState(() =>
    normalizeSettings({}, translationLanguage, initialThemeRef.current)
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
  const migratedIdentityRef = useRef(false);

  settingsRef.current = settings;
  translationLangRef.current = translationLanguage;

  // Keep DOM dark class synchronized with current theme state
  useEffect(() => {
    applyThemeToDom(settings.theme);
  }, [settings.theme]);

  const persistPatch = useCallback(
    async (patch) => {
      const nextSettings = normalizeSettings(
        { ...settingsRef.current, ...patch },
        translationLangRef.current,
        settingsRef.current.theme
      );
      settingsRef.current = nextSettings;
      setSettings(nextSettings);

      if (patch.theme) {
        applyThemeToDom(nextSettings.theme);
      }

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

  // Subscribe to app_settings ('default') in Dexie & migrate legacy shop identity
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

      const fallbackTheme = SUPPORTED_THEMES.includes(stored.theme)
        ? stored.theme
        : settingsRef.current.theme || initialThemeRef.current;

      const normalized = normalizeSettings(
        stored,
        translationLangRef.current,
        fallbackTheme
      );
      settingsRef.current = normalized;
      setSettings(normalized);
      applyThemeToDom(normalized.theme);

      if (
        SUPPORTED_LANGUAGES.includes(normalized.language) &&
        normalized.language !== translationLangRef.current
      ) {
        setTranslationLanguage(normalized.language);
      }

      // Automatically migrate legacy shop identity or missing theme in IndexedDB
      const identityCheck = resolveShopIdentity(stored);
      const needsThemePersist = !SUPPORTED_THEMES.includes(stored.theme);
      if ((identityCheck.needsMigration || needsThemePersist) && !migratedIdentityRef.current) {
        migratedIdentityRef.current = true;
        const migrationPatch = {};
        if (identityCheck.needsMigration) {
          migrationPatch.shopName = identityCheck.shopName;
          migrationPatch.shopLocation = identityCheck.shopLocation;
        }
        if (needsThemePersist) {
          migrationPatch.theme = normalized.theme;
        }
        void updateRecord('app_settings', 'default', migrationPatch).catch(() => {});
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

  const setTheme = useCallback(
    async (nextTheme) => {
      if (!SUPPORTED_THEMES.includes(nextTheme)) return false;
      applyThemeToDom(nextTheme);
      return persistPatch({ theme: nextTheme });
    },
    [persistPatch]
  );

  const toggleTheme = useCallback(() => {
    const next = settingsRef.current.theme === 'dark' ? 'light' : 'dark';
    return setTheme(next);
  }, [setTheme]);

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
      if(sharedShopEnabled && !silent) window.dispatchEvent(new Event('shared-shop-lock'));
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
      shopName: settings.shopName,
      shopLocation: settings.shopLocation,
      theme: settings.theme,
      isDark: settings.theme === 'dark',
      setTheme,
      toggleTheme,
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
      setSharedRole: setRole,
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
      setTheme,
      toggleTheme,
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
