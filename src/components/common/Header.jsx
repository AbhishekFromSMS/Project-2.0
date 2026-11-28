import { BookOpen, Moon, Sun, KeyRound, ShieldCheck } from 'lucide-react';
import { useSettings } from '../../context/SettingsContext';
import { useNetworkSync } from '../../hooks/useNetworkSync';
import { useTranslation } from '../../i18n/useTranslation';
import OmniSearch from './OmniSearch';

export default function Header({shopName,shopLocation,onSelectProduct,onSelectSeller}) {
  const {language,toggleLanguage,t}=useTranslation();
  const {enableGlobalSearch,isOwner,isDark,toggleTheme,requestOwnerAccess,lockToStaff}=useSettings();
  const {isOnline,pendingCount,syncEnabled}=useNetworkSync();
  return <header className="register-mast"><div className="mast-row">
    <div className="mast-brand"><BookOpen aria-hidden="true"/><div><h1>{shopName}</h1><p>{shopLocation}{!isOnline?' · Offline':syncEnabled&&pendingCount?' · '+pendingCount+' '+(language==='hi'?'बाकी':'pending'):''}</p></div></div>
    <div className="mast-tools">
      <button title={t(isOwner?'header.staffModeBadge':'header.switchToOwner')} aria-label={t(isOwner?'header.staffModeBadge':'header.switchToOwner')} onClick={()=>isOwner?lockToStaff():requestOwnerAccess(t('auth.switchToOwnerAction'))}>{isOwner?<ShieldCheck size={19}/>:<KeyRound size={19}/>}</button>
      <button title={t(isDark?'header.themeToggleToLight':'header.themeToggleToDark')} aria-label={t(isDark?'header.themeToggleToLight':'header.themeToggleToDark')} onClick={toggleTheme}>{isDark?<Sun size={19}/>:<Moon size={19}/>}</button>
      <button title={t('header.langToggleTitle')} onClick={toggleLanguage}>{language==='hi'?'EN':'हिं'}</button>
    </div></div>
    {enableGlobalSearch&&<div className="mast-search"><OmniSearch onSelectProduct={onSelectProduct} onSelectSeller={onSelectSeller}/></div>}
  </header>;
}
