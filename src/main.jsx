import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { ToastProvider } from './components/ui/Toast';
import { AppDataProvider } from './context/AppDataContext';
import { SettingsProvider } from './context/SettingsContext';
import { LanguageProvider } from './i18n/useTranslation';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LanguageProvider>
      <ToastProvider>
        <SettingsProvider>
          <AppDataProvider>
            <App />
          </AppDataProvider>
        </SettingsProvider>
      </ToastProvider>
    </LanguageProvider>
  </StrictMode>
);
