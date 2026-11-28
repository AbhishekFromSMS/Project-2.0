import { useCallback, useState } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import PinLockScreen from './components/auth/PinLockScreen';
import Header from './components/common/Header';
import Navigation from './components/common/Navigation';
import SplashScreen from './components/common/SplashScreen';
import { useAppData } from './context/AppDataContext';
import { useSettings } from './context/SettingsContext';
import BillsListView from './features/bills/BillsListView';
import NewBillView from './features/billing/NewBillView';
import CategoriesView from './features/categories/CategoriesView';
import CompaniesView from './features/companies/CompaniesView';
import ProductsView from './features/products/ProductsView';
import ReportsView from './features/reports/ReportsView';
import SellersView from './features/sellers/SellersView';
import SettingsView from './features/settings/SettingsView';
import { useTranslation } from './i18n/useTranslation';

export default function App() {
  const { t } = useTranslation();
  const { isReady, hydrationError, retryHydration } = useAppData();
  const { isSettingsReady, lockToStaff } = useSettings();

  const [activeTab, setActiveTab] = useState('new-bill');
  const [editingBill, setEditingBill] = useState(null);
  const [focusedProductRequest, setFocusedProductRequest] = useState(null);
  const [focusedSellerRequest, setFocusedSellerRequest] = useState(null);
  const [showSplash, setShowSplash] = useState(true);
  // Session unlock & role stay strictly in React memory
  const [isSessionUnlocked, setIsSessionUnlocked] = useState(false);

  const shopName = import.meta.env.VITE_DEFAULT_SHOP_NAME;
  const shopLocation = import.meta.env.VITE_DEFAULT_SHOP_LOCATION;

  const handleSplashFinished = useCallback(() => {
    setShowSplash(false);
  }, []);

  const handleSessionUnlocked = useCallback(() => {
    lockToStaff({ silent: true });
    setIsSessionUnlocked(true);
  }, [lockToStaff]);

  const handleTabChange = useCallback((nextTab) => {
    if (nextTab !== 'new-bill') {
      setEditingBill(null);
    }
    setActiveTab(nextTab);
  }, []);

  const handleEditBill = useCallback((bill) => {
    if (!bill) return;
    setEditingBill(bill);
    setActiveTab('new-bill');
  }, []);

  const handleBillSaved = useCallback(() => {
    setEditingBill(null);
    setActiveTab('bills');
  }, []);

  const handleCancelEdit = useCallback(() => {
    setEditingBill(null);
    setActiveTab('bills');
  }, []);

  const handleSelectProductFromSearch = useCallback((product) => {
    if (!product) return;
    setEditingBill(null);
    setFocusedProductRequest({
      product,
      requestId: `${product.id}-${Date.now()}-${Math.random()}`,
    });
    setActiveTab('products');
  }, []);

  const handleSelectSellerFromSearch = useCallback((seller) => {
    if (!seller) return;
    setEditingBill(null);
    setFocusedSellerRequest({
      seller,
      requestId: `${seller.id}-${Date.now()}-${Math.random()}`,
    });
    setActiveTab('sellers');
  }, []);

  const handleClearFocusedProduct = useCallback(() => {
    setFocusedProductRequest(null);
  }, []);

  const handleClearFocusedSeller = useCallback(() => {
    setFocusedSellerRequest(null);
  }, []);

  const renderActiveView = () => {
    switch (activeTab) {
      case 'new-bill':
        return (
          <NewBillView
            key={editingBill ? `edit-${editingBill.id}` : 'new-bill'}
            initialEditBill={editingBill}
            onSaved={handleBillSaved}
            onCancelEdit={handleCancelEdit}
          />
        );
      case 'bills':
        return (
          <BillsListView
            onNavigateNewBill={() => {
              setEditingBill(null);
              setActiveTab('new-bill');
            }}
            onEditBill={handleEditBill}
          />
        );
      case 'products':
        return (
          <ProductsView
            focusedProductRequest={focusedProductRequest}
            onFocusedProductHandled={handleClearFocusedProduct}
          />
        );
      case 'companies':
        return <CompaniesView />;
      case 'categories':
        return <CategoriesView />;
      case 'sellers':
        return (
          <SellersView
            focusedSellerRequest={focusedSellerRequest}
            onFocusedSellerHandled={handleClearFocusedSeller}
          />
        );
      case 'reports':
        return <ReportsView />;
      case 'settings':
        return <SettingsView />;
      default:
        return (
          <NewBillView
            key={editingBill ? `edit-${editingBill.id}` : 'new-bill'}
            initialEditBill={editingBill}
            onSaved={handleBillSaved}
            onCancelEdit={handleCancelEdit}
          />
        );
    }
  };

  if (showSplash) {
    return (
      <div className="min-h-screen bg-slate-900">
        <SplashScreen
          isReady={isReady && isSettingsReady}
          onFinished={handleSplashFinished}
        />
      </div>
    );
  }

  if (hydrationError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
        <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-6 text-center shadow-lg">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="text-base font-bold text-slate-900">
            {t('settings.hydrationErrorTitle')}
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            {t('settings.hydrationErrorDesc')}
          </p>
          <button
            type="button"
            onClick={() => void retryHydration()}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-500"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{t('settings.retryBtn')}</span>
          </button>
        </div>
      </div>
    );
  }

  if (!isSessionUnlocked) {
    return (
      <PinLockScreen
        shopName={shopName}
        shopLocation={shopLocation}
        onAuthenticated={handleSessionUnlocked}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
      <Header
        shopName={shopName}
        shopLocation={shopLocation}
        onSelectProduct={handleSelectProductFromSearch}
        onSelectSeller={handleSelectSellerFromSearch}
      />
      <Navigation activeTab={activeTab} onTabChange={handleTabChange} />

      <main className="mx-auto w-full max-w-[1440px] px-4 py-5 pb-24 sm:px-6 md:pb-8 lg:px-8">
        {renderActiveView()}
      </main>
    </div>
  );
}
