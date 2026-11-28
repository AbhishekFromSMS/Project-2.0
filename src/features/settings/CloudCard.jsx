import { useEffect, useState } from 'react';
import { buildBackupPayload, restoreBackup, validateBackupData } from '../../services/backupService';
import * as cloud from '../../services/cloudBackup';

export default function CloudCard({ language }) {
  const hi = language === 'hi';
  const tr = (en, hindi) => hi ? hindi : en;
  const [user, setUser] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  useEffect(() => { let active = true; cloud.currentAccount().then(a => active && setUser(a)).catch(e => { if (active && e.status !== 401) setNotice(e.message); }); return () => { active = false; }; }, []);
  async function run(fn) {
    setBusy(true); setNotice('');
    try { await fn(); } catch (err) { setNotice(err.message); } finally { setBusy(false); }
  }
  const button = 'min-h-11 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white disabled:opacity-50';
  async function restore() {
    const entry = await cloud.latestBackup();
    if (!entry) { setNotice(tr('No cloud backup yet.', 'अभी कोई क्लाउड बैकअप नहीं है।')); return; }
    const backup = validateBackupData(entry.payload);
    if (!window.confirm(tr('Replace this device’s shop data with the backup from ', 'इस डिवाइस का दुकान डेटा इस बैकअप से बदलें — ') + new Date(entry.$createdAt).toLocaleString() + '?')) return;
    await restoreBackup(backup);
    window.location.reload();
  }
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
    <h3 className="font-bold">{tr('Cloud backup', 'क्लाउड बैकअप')}</h3>
    <p className="my-2 text-sm">{tr('Save a private copy of this shop and restore it on another device.', 'दुकान की निजी कॉपी सेव करें और दूसरे डिवाइस पर वापस लाएँ।')}</p>
    {user ? <div className="space-y-3"><p className="text-sm">{user.email}</p><div className="flex flex-wrap gap-2">
      <button disabled={busy} className={button} onClick={() => run(async () => { await cloud.uploadBackup(user.$id, await buildBackupPayload()); setNotice(tr('Backup saved.', 'बैकअप सेव हो गया।')); })}>{tr('Back up now', 'बैकअप लें')}</button>
      <button disabled={busy} className={button} onClick={() => run(restore)}>{tr('Restore latest', 'पिछला बैकअप लाएँ')}</button>
      <button disabled={busy} onClick={() => run(async () => { await cloud.signOut(); setUser(null); })}>{tr('Sign out','साइन आउट')}</button></div></div>
    : <form className="grid gap-3" onSubmit={e => { e.preventDefault(); const form = e.currentTarget; const register = e.nativeEvent.submitter?.value === 'register'; const data = new FormData(form); run(async () => { setUser(await cloud.signIn(String(data.get('email')).trim(), data.get('password'), register)); form.reset(); }); }}>
      <label className="grid text-sm">{tr('Email','ईमेल')}<input type="email" name="email" required autoComplete="email" className="min-h-11 rounded-lg border bg-transparent px-3 dark:border-slate-600"/></label>
      <label className="grid text-sm">{tr('Password','पासवर्ड')}<input type="password" name="password" required minLength={8} autoComplete="current-password" className="min-h-11 rounded-lg border bg-transparent px-3 dark:border-slate-600"/></label>
      <div className="flex gap-3"><button className={button} disabled={busy}>{tr('Sign in','साइन इन')}</button><button value="register" disabled={busy}>{tr('Create account','खाता बनाएँ')}</button></div>
    </form>}
    <p role="status" className="mt-2 text-sm">{busy ? tr('Working…','कृपया रुकें…') : notice}</p>
  </section>;
}
