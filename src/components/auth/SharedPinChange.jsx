import { useState } from 'react';
import { shopRequest } from '../../services/sharedShop';

export default function SharedPinChange() {
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  async function submit(event) {
    event.preventDefault();
    if(busy)return;
    const data=Object.fromEntries(new FormData(event.currentTarget));
    if(data.staff!==data.confirmStaff || data.owner!==data.confirmOwner){
      setError('PIN confirmation does not match.');
      return;
    }
    setBusy(true);
    setError('');
    try{
      await shopRequest('change',data);
      window.dispatchEvent(new Event('shared-shop-lock'));
    }catch(error){setError(error.message);}
    finally{setBusy(false);}
  }
  return <details>
    <summary>Change shared PINs</summary>
    <form className="folio-paper" onSubmit={submit}>
      {Object.entries({currentPin:'Current owner PIN',staff:'New staff PIN',confirmStaff:'Confirm staff PIN',
        owner:'New owner PIN',confirmOwner:'Confirm owner PIN'}).map(([name,label])=><label className="folio-field" key={name}>
          <span>{label}</span><input name={name} type="password" inputMode="numeric" required pattern="[0-9]{4}" maxLength={4} autoComplete="off"/>
        </label>)}
      {error&&<p role="alert">{error}</p>}
      <button className="folio-primary" disabled={busy}>Save shared PINs and sign out</button>
    </form>
  </details>;
}
