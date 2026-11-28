import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { ToastProvider } from './components/ui/Toast';
import { AppDataProvider } from './context/AppDataContext';
import { SettingsProvider } from './context/SettingsContext';
import { LanguageProvider } from './i18n/useTranslation';
import './index.css';

// Synchronize persisted theme before React mounts to prevent light/dark flash
try {
  const savedTheme = window.localStorage.getItem('spt_theme');
  const isDark = savedTheme === 'dark';
  document.documentElement.classList.toggle('dark', isDark);
  document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
} catch {
  // Ignore storage restrictions
}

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

import './mobile.css';
if (import.meta.env.PROD && 'serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(console.error));
