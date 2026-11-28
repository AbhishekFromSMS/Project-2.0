import { useState } from 'react';
import Header from './components/common/Header';
import Navigation from './components/common/Navigation';
import SplashScreen from './components/common/SplashScreen';
import BillsListView from './features/bills/BillsListView';
import NewBillView from './features/billing/NewBillView';
import CategoriesView from './features/categories/CategoriesView';
import CompaniesView from './features/companies/CompaniesView';
import ProductsView from './features/products/ProductsView';
import ReportsView from './features/reports/ReportsView';
import SellersView from './features/sellers/SellersView';
import SettingsView from './features/settings/SettingsView';

export default function App() {
  const [activeTab, setActiveTab] = useState('new-bill');
  const [showSplash, setShowSplash] = useState(true);

  const shopName = import.meta.env.VITE_DEFAULT_SHOP_NAME;
  const shopLocation = import.meta.env.VITE_DEFAULT_SHOP_LOCATION;

  const renderActiveView = () => {
    switch (activeTab) {
      case 'new-bill':
        return <NewBillView />;
      case 'bills':
        return <BillsListView onNavigateNewBill={() => setActiveTab('new-bill')} />;
      case 'products':
        return <ProductsView />;
      case 'companies':
        return <CompaniesView />;
      case 'categories':
        return <CategoriesView />;
      case 'sellers':
        return <SellersView />;
      case 'reports':
        return <ReportsView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <NewBillView />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
      {showSplash && (
        <SplashScreen isReady onFinished={() => setShowSplash(false)} />
      )}

      <Header shopName={shopName} shopLocation={shopLocation} pendingCount={0} />
      <Navigation activeTab={activeTab} onTabChange={setActiveTab} />

      <main className="mx-auto w-full max-w-[1440px] px-4 py-5 pb-24 sm:px-6 md:pb-8 lg:px-8">
        {renderActiveView()}
      </main>
    </div>
  );
}
