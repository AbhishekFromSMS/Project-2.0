import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import SharedPinChange from './components/auth/SharedPinChange';
import SharedShopGate from './components/auth/SharedShopGate';
import { sharedShopEnabled, shopRequest, syncSharedShop } from './services/sharedShop';
import PinLockScreen from './components/auth/PinLockScreen';
import Header from './components/common/Header';
import Navigation from './components/common/Navigation';
import SplashScreen from './components/common/SplashScreen';
import { useAppData } from './context/AppDataContext';
import { DEFAULT_SHOP_LOCATION, DEFAULT_SHOP_NAME, useSettings } from './context/SettingsContext';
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
  const { language, t } = useTranslation();
  const { isReady, hydrationError, retryHydration } = useAppData();
  const {
    isSettingsReady,
    shopName: storedShopName,
    shopLocation: storedShopLocation,
    lockToStaff,
    setSharedRole,
    isOwner,
  } = useSettings();

  const [activeTab, setActiveTab] = useState('new-bill');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [editingBill, setEditingBill] = useState(null);
  const [focusedProductRequest, setFocusedProductRequest] = useState(null);
  const [focusedSellerRequest, setFocusedSellerRequest] = useState(null);
  const [showSplash, setShowSplash] = useState(true);
  // Session unlock & role stay strictly in React memory
  const [isSessionUnlocked, setIsSessionUnlocked] = useState(false);

  const displayShopName =
    (!storedShopName || storedShopName === DEFAULT_SHOP_NAME) && language === 'hi'
      ? t('common.shopNameDefault')
      : storedShopName || t('common.shopNameDefault');

  const displayShopLocation =
    (!storedShopLocation || storedShopLocation === DEFAULT_SHOP_LOCATION) && language === 'hi'
      ? t('common.shopLocationDefault')
      : storedShopLocation || t('common.shopLocationDefault');

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = `${t('common.appName')} — ${displayShopName}`;
    }
  }, [displayShopName, t]);

  useEffect(()=>{window.scrollTo(0,0);},[activeTab]);

  const handleSplashFinished = useCallback(() => {
    setShowSplash(false);
  }, []);

  const [syncFailure,setSyncFailure]=useState('');
  const handleSessionUnlocked = useCallback(({role}={}) => {
    if(sharedShopEnabled){
      setSharedRole(role);
    } else lockToStaff({silent:true});
    setIsSessionUnlocked(true);
  },[lockToStaff,setSharedRole]);

  useEffect(()=>{
    if(!sharedShopEnabled || !isSessionUnlocked) return undefined;
    let active=true, running=false;
    const sync=async()=>{
      if(running || !active) return;
      running=true;
      try {
        const {role}=await shopRequest('session');
        if(!active) return;
        await syncSharedShop(role);
        if(active)setSyncFailure('');
      } catch(error){
        if(!active)return;
        if(error.status===401){setIsSessionUnlocked(false);setSharedRole('staff');}
        else setSyncFailure(error.message);
      } finally {running=false;}
    };
    const lock=()=>{
      setIsSessionUnlocked(false);setSharedRole('staff');
      void shopRequest('logout',{}).catch(()=>{});
    };
    const timer=window.setInterval(sync,10000);
    window.addEventListener('online',sync);
    window.addEventListener('focus',sync);
    window.addEventListener('shared-shop-lock',lock);
    return ()=>{
      active=false;
      window.clearInterval(timer);
      window.removeEventListener('online',sync);
      window.removeEventListener('focus',sync);
      window.removeEventListener('shared-shop-lock',lock);
    };
  },[isSessionUnlocked,setSharedRole]);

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
      <div className="min-h-screen bg-slate-950">
        <SplashScreen
          shopName={displayShopName}
          shopLocation={displayShopLocation}
          isReady={isReady && isSettingsReady}
          onFinished={handleSplashFinished}
        />
      </div>
    );
  }

  if (hydrationError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 dark:bg-slate-950">
        <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-6 text-center shadow-lg dark:border-red-900/60 dark:bg-slate-900">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {t('settings.hydrationErrorTitle')}
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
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
    if(sharedShopEnabled) return <SharedShopGate shopName={displayShopName}
      onAuthenticated={handleSessionUnlocked} prepare={(role,migrate)=>syncSharedShop(role,{migrate})}/>;
    return (
      <PinLockScreen
        shopName={displayShopName}
        shopLocation={displayShopLocation}
        onAuthenticated={handleSessionUnlocked}
      />
    );
  }

  return (
    <div className="relative flex min-h-screen bg-slate-100 text-slate-800 transition-colors duration-200 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Left Sidebar Rail + Mobile Floating Bottom Dock */}
      <Navigation
        activeTab={activeTab}
        onTabChange={handleTabChange}
        shopName={displayShopName}
        shopLocation={displayShopLocation}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
      />

      {/* Right Workspace Column */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        <Header
          shopName={displayShopName}
          shopLocation={displayShopLocation}
          sidebarCollapsed={sidebarCollapsed}
          onSelectProduct={handleSelectProductFromSearch}
          onSelectSeller={handleSelectSellerFromSearch}
        />

        <main data-view={activeTab} className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 pb-28 sm:px-6 md:pb-8 lg:px-8">
          {sharedShopEnabled && <div className="flex justify-end gap-3">
            {syncFailure&&<p role="status" className="folio-warning">Cloud sync paused. {syncFailure}</p>}
            {isOwner&&<SharedPinChange/>}
            <button type="button" className="folio-back" onClick={()=>window.dispatchEvent(new Event('shared-shop-lock'))}>Sign out</button>
          </div>}
          {renderActiveView()}
        </main>
      </div>
    </div>
  );
}
