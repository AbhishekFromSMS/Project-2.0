import { useEffect, useState } from 'react';
import { shopRequest } from '../../services/sharedShop';
import { exportBackupToJson } from '../../services/backupService';

export default function SharedShopGate({onAuthenticated, shopName, prepare}) {
  const [status,setStatus]=useState(null);
  const [mode,setMode]=useState('login');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  async function refresh() {
    setError('');
    try {
      const next=await shopRequest('status');
      setStatus(next);
      setMode(next.configured?'login':'setup');
    } catch(e){setError(e.message);}
  }
  useEffect(()=>{void refresh();},[]);
  async function submit(event) {
    event.preventDefault();
    if(busy)return;
    const data=Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);setError('');setNotice('');
    try {
      if(mode==='setup' || mode==='reset'){
        if(data.staff!==data.confirmStaff || data.owner!==data.confirmOwner) throw new Error('PIN confirmation does not match.');
        await shopRequest(mode,data);
        if(mode==='setup') {
          await shopRequest('login',{role:'owner',pin:data.owner});
          await prepare('owner',true);
          onAuthenticated({role:'owner'});
        } else {
          await refresh();
          setNotice('PINs changed. Sign in with the new PIN.');
        }
      } else {
        await shopRequest('login',data);
        await prepare(data.role,data.migrate==='on');
        onAuthenticated({role:data.role});
      }
    } catch(e) {
      setError(e.message);
      if(mode==='setup') {
        try {
          const next=await shopRequest('status');
          if(next.configured){setStatus(next);setMode('login');}
        } catch { /* Keep the original error visible. */ }
      }
    } finally {setBusy(false);}
  }
  const field=(name,label,type='text',options={})=><label className="folio-field" key={name}>
    <span>{label}</span><input name={name} type={type} required {...options}/>
  </label>;
  const pin=(name,label)=>field(name,label,'password',{inputMode:'numeric',maxLength:4,pattern:'[0-9]{4}',autoComplete:'off'});
  return <div className="folio-gate"><section className="folio-paper" style={{width:'min(100%,420px)'}}>
    <h1>{shopName}</h1>
    {error&&<p className="folio-warning" role="alert">{error}</p>}
    {notice&&<p role="status">{notice}</p>}
    {!status ? (error?<button className="folio-primary" onClick={refresh}>Retry</button>:<p>Connecting to shared shop…</p>) :
      <form key={mode} onSubmit={submit}>
        <fieldset disabled={busy}>
          <legend>{mode==='setup'?'Set up shared shop':mode==='reset'?'Reset shared PINs':'Sign in to shared shop'}</legend>
          {mode==='login'?<>
            <label className="folio-field"><span>Role</span><select name="role"><option value="staff">Staff</option><option value="owner">Owner</option></select></label>
            {pin('pin','PIN')}
            <label><input name="migrate" type="checkbox"/> Upload this device’s records on first owner sign-in</label>
          </>:<>
            {mode==='setup'&&<>
              {field('setupCode','One-time owner setup code','password',{maxLength:200})}
              {field('question','Security question','text',{minLength:8,maxLength:160})}
            </>}
            {mode==='reset'&&<p>{status.question}</p>}
            {field('answer','Private security answer','password',{minLength:12,maxLength:200,autoComplete:'off'})}
            {pin('staff','Staff PIN')}{pin('confirmStaff','Confirm staff PIN')}
            {pin('owner','Owner PIN')}{pin('confirmOwner','Confirm owner PIN')}
          </>}
          <button className="folio-primary" type="submit">{busy?'Connecting…':mode==='login'?'Sign in':mode==='setup'?'Create shared PINs':'Reset both PINs'}</button>
          {status.configured&&<button className="folio-back" type="button" onClick={()=>{setError('');setMode(mode==='reset'?'login':'reset');}}>{mode==='reset'?'Back to sign in':'Forgot PIN?'}</button>}
        </fieldset>
      </form>}
    {error&&<button className="folio-back" onClick={()=>void exportBackupToJson().catch(e=>setError(e.message))}>Export this device’s backup</button>}
  </section></div>;
}
