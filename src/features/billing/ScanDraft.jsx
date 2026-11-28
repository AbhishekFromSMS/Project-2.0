import { useRef, useState } from 'react';
import { ArrowLeft, FileUp, ClipboardPaste, ChevronDown, Check, AlertTriangle, Trash2, Plus } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../components/ui/Toast';
import { importScannedBills, validateScannedBillsPayload } from '../../services/scannedBillsImportService';
import { calculateBillTotals } from '../../services/taxService';
import { formatINR } from '../../utils/formatters';

const blankLine = () => ({name:'', aliases:[], qty:1, unit_symbol:'pcs', base_unit:'pcs', conversion_ratio:1, input_mode:'NET_RATE', net_rate:0, entered_amount:0, gst_included:false, tax_rate:0, mrp:0, needs_review:false, note:''});
const moneyFields = ['total_taxable','total_tax','total_amount'];

function Field({label, value, change, type='text', required=false, positive=false, options, wide=false}) {
  const attrs = {value:value ?? '', required, onChange:e=>change(e.target.value)};
  return <label className={wide ? 'folio-field wide':'folio-field'}><span>{label}</span>{options ?
    <select {...attrs}>{options.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select> :
    <input type={type} {...attrs} min={type==='number' ? (positive ? 0.000001 : 0) : undefined} step={type==='number'?'any':undefined} />}</label>;
}

export default function ScanDraft({onClose,onSaved}) {
  const {language}=useTranslation();
  const say=(en,hi)=>language==='hi'?hi:en;
  const {refreshData}=useAppData();
  const {toast}=useToast();
  const file=useRef(null), saving=useRef(false);
  const [source,setSource]=useState(''), [batch,setBatch]=useState([]), [current,setCurrent]=useState(0);
  const [error,setError]=useState(''), [busy,setBusy]=useState(false), [ack,setAck]=useState(false);
  const bill=batch[current];
  const patch=b=>{setAck(false);setBatch(list=>list.map((old,i)=>i===current?{...old,...b}:old));};
  const amountSource = bill?.amount_source || 'SCANNED_TOTAL';
  const sourceLabel = amountSource === 'CALCULATED'
    ? say('Recalculate from line inputs', 'लाइन इनपुट से फिर हिसाब')
    : amountSource === 'SCANNED_TAXABLE'
      ? say('Use scanned net amounts + GST', 'स्कैन किया नेट अमाउंट + GST')
      : say('Use scanned invoice total', 'स्कैन किए बिल का कुल');
  const units = ['pcs','case','pack','ct','box','pkt','doz','kg','gm','ml','ltr','bag','tin'];
  function load(raw) {
    try {
      const parsed=validateScannedBillsPayload(raw.trim().replace(/^\uFEFF/,''));
      const drafts=parsed.bills.map(b=>{
        const rawTotals=b.totals || {};
        const totals={
          total_taxable:Number(rawTotals.total_taxable ?? rawTotals.taxable ?? 0),
          total_tax:Number(rawTotals.total_tax ?? rawTotals.tax ?? 0),
          total_amount:Number(rawTotals.total_amount ?? rawTotals.total ?? 0),
        };
        return {...b,bill_type:b.bill_type === 'GST' ? 'GST' : 'NON_GST',seller:{...b.seller},
          discount:b.discount??0,amount_source:b.amount_source || 'SCANNED_TOTAL',totals,
          items:b.items.map(row=>({...blankLine(),...row,
            rate:row.rate ?? row.list_rate ?? row.gross_rate ?? '',
            deal_percent:row.deal_percent ?? row.deal ?? 0,
            discount_percent:row.discount_percent ?? row.disc_percent ?? row.disc ?? 0,
            net_amount:row.net_amount ?? row.entered_amount ?? '',
            aliases:Array.isArray(row.aliases)?row.aliases:[],draftKey:crypto.randomUUID()
          }))};
      });
      setBatch(drafts);setCurrent(0);setAck(false);setError('');window.scrollTo(0,0);
    } catch(e){setError(e.message);}
  }
  function linePatch(i,key,value){patch({items:bill.items.map((row,j)=>j===i?{...row,[key]:value}:row)});}
  const calculatedTotals=bill ? calculateBillTotals({
    billType:bill.bill_type,
    discount:amountSource === 'CALCULATED' ? Math.max(0,Number(bill.discount)||0) : 0,
    items:bill.items.map(row=>{
      const qty=Math.max(0,Number(row.qty)||0), rate=Number(row.rate);
      const deal=Math.max(0,Number(row.deal_percent)||0), lineDiscount=Math.max(0,Number(row.discount_percent)||0);
      const derived=Number.isFinite(rate) && rate > 0 ? qty*rate*(1-deal/100)*(1-lineDiscount/100) : Number(row.net_amount ?? row.entered_amount)||0;
      const useScanned=amountSource !== 'CALCULATED';
      return {qty,taxRate:Math.max(0,Number(row.tax_rate)||0),netRate:useScanned?(qty?derived/qty:0):Math.max(0,Number(row.net_rate)||0),finalAmount:useScanned?derived:Math.max(0,Number(row.entered_amount)||0),mode:useScanned?'FINAL_AMOUNT':(row.input_mode==='FINAL_AMOUNT'?'FINAL_AMOUNT':'NET_RATE'),gstIncluded:false};
    })
  }) : null;
  const scanned=bill ? bill.totals : null;
  const scannedTaxable=Number(scanned?.total_taxable)||0, scannedTax=Number(scanned?.total_tax)||0;
  const scannedInvoiceTotal=Number(scanned?.total_amount)||Number((scannedTaxable+scannedTax).toFixed(2));
  const calculated=[calculatedTotals?.totalTaxable||0,calculatedTotals?.totalTax||0,calculatedTotals?.totalAmount||0];
  const selected=[amountSource==='CALCULATED'?calculated[0]:scannedTaxable,amountSource==='CALCULATED'?calculated[1]:scannedTax,amountSource==='CALCULATED'?calculated[2]:scannedInvoiceTotal];
  const mismatch=bill&&moneyFields.some((k,i)=>Math.round(Number(scanned?.[k]||0)*100)!==Math.round(calculated[i]*100));
  async function save(e) {
    e.preventDefault();if(saving.current)return;
    if(!bill.items.length){setError(say('Add a line item.','एक आइटम जोड़ें।'));return;}
    saving.current=true;setBusy(true);setError('');
    try{
      const result=await importScannedBills({format:'ShopTracker-ScannedBills',version:1,bills:[{...bill,amount_source:amountSource,scanned_totals:scanned}]});
      if(!result.importedCount){setError(say('This seller, invoice number and date are already in the register.','इस विक्रेता का यह बिल पहले से दर्ज है।'));return;}
      await refreshData();toast.success(say('Bill saved','बिल सेव हो गया'));
      const remaining=batch.filter((_,i)=>i!==current);setBatch(remaining);setCurrent(0);setAck(false);window.scrollTo(0,0);
      if(!remaining.length)onSaved();
    }catch(e){setError(e.message);}finally{saving.current=false;setBusy(false);}
  }
  function back(){if(!bill||window.confirm(say('Discard the remaining scanned drafts?','बचे हुए ड्राफ्ट हटाएँ?')))onClose();}
  return <div className="folio-editor">
    <button className="folio-back" disabled={busy} onClick={back}><ArrowLeft size={17}/>{say('Manual entry','मैनुअल एंट्री')}</button>
    <header className="folio-heading"><h2>{bill?say('Review bill','बिल जाँचें'):say('Import a bill','बिल इम्पोर्ट करें')}</h2>{bill&&<strong>{formatINR(totals.totalAmount)}</strong>}</header>
    {!bill ? <section className="folio-paper">
      <h3>{say('Scanned invoice JSON','स्कैन किए बिल का JSON')}</h3>
      <p>{say('Open a ShopTracker-ScannedBills v1 file or paste its text. You can edit every line before saving.','ShopTracker-ScannedBills v1 फ़ाइल चुनें या टेक्स्ट पेस्ट करें। सेव करने से पहले हर लाइन बदल सकते हैं।')}</p>
      <input ref={file} type="file" hidden accept=".json,application/json,text/plain" onChange={async e=>{const f=e.target.files?.[0];e.target.value='';if(f)try{load(await f.text());}catch(err){setError(err.message);}}}/>
      <button type="button" className="folio-file" onClick={()=>file.current.click()}><FileUp/>{say('Choose JSON file','JSON फ़ाइल चुनें')}</button>
      <label className="folio-field"><span>{say('Or paste JSON text','या JSON टेक्स्ट पेस्ट करें')}</span><textarea rows={7} spellCheck={false} value={source} onChange={e=>setSource(e.target.value)} placeholder={'{"format": "ShopTracker-ScannedBills", …}'}/></label>
      <button className="folio-primary" disabled={!source.trim()} onClick={()=>load(source)}><ClipboardPaste size={17}/>{say('Fill bill form','बिल फ़ॉर्म भरें')}</button>
    </section> : <form onSubmit={save} onInvalidCapture={e=>{const line=e.target.closest("details");if(line)line.open=true;}}>
      {batch.length>1&&<Field label={say('Draft to review','ड्राफ्ट चुनें')} value={current} options={batch.map((b,i)=>[i,(i+1)+'. '+(b.bill_number||b.seller?.name||'—')])} change={v=>{setCurrent(Number(v));setAck(false);setError('');}}/>}
      <section className="folio-paper"><h3>{say('Invoice details','बिल की जानकारी')}</h3><div className="folio-grid">
      <Field label={say('Bill type','बिल प्रकार')} options={[['NON_GST',say('Non-GST','बिना GST')],['GST','GST']]} value={bill.bill_type} change={v=>patch({bill_type:v})}/>
      <Field label={say('Invoice date','बिल की तारीख')} type="date" required value={bill.bill_date} change={v=>patch({bill_date:v})}/>
      <Field label={say('Invoice number','बिल नंबर')} required={bill.bill_type==='GST'} value={bill.bill_number} change={v=>patch({bill_number:v})}/>
      <Field label={say('Discount ₹','छूट ₹')} type="number" required value={bill.discount} change={v=>patch({discount:v})}/>
      {Object.entries({name:say('Seller','विक्रेता'),phone:say('Phone','फ़ोन'),gstin:'GSTIN',address:say('Address','पता')}).map(([k,label])=><Field key={k} label={label} required={k==='name'&&bill.bill_type==='GST'} value={bill.seller[k]} change={v=>patch({seller:{...bill.seller,[k]:v}})}/>)}
      </div></section>
      <div className="folio-section"><h3>{say('Line items','आइटम')}</h3><span>{bill.items.length}</span></div>
      {bill.items.map((row,i)=><details key={row.draftKey} className="folio-line" open={undefined}><summary>
        <span className="line-no">{String(i+1).padStart(2,'0')}</span><span><b>{row.name||say('New item','नया आइटम')}</b><small>{row.qty} {row.unit_symbol} · GST {row.tax_rate}% {row.needs_review&&' · ⚑ '+say('Check','जाँचें')}</small></span><strong>{formatINR(totals.calculatedItems[i].lineTotal)}</strong><ChevronDown size={16}/></summary>
        <div className="folio-grid">{row.needs_review&&row.note&&<p className="folio-warning wide">{row.note}</p>}
        <Field wide label={say('Product name','सामान का नाम')} required value={row.name} change={v=>linePatch(i,'name',v)}/>
        <Field wide label={say('Aliases (comma separated)','दूसरे नाम (कॉमा से अलग)')} value={row.aliases.join(', ')} change={v=>linePatch(i,'aliases',v.split(',').map(a=>a.trimStart()))}/>
        {Object.entries({qty:say('Quantity','मात्रा'),unit_symbol:say('Unit','इकाई'),base_unit:say('Base unit','बेस इकाई'),conversion_ratio:say('Units per pack','पैक अनुपात'),net_rate:say('Net rate ₹','नेट रेट ₹'),entered_amount:say('Line amount ₹','लाइन राशि ₹'),tax_rate:'GST %',mrp:'MRP ₹'}).map(([k,label])=><Field key={k} label={label} type={['unit_symbol','base_unit'].includes(k)?'text':'number'} positive={['qty','conversion_ratio'].includes(k)} required value={row[k]} change={v=>linePatch(i,k,v)}/>)}
        <Field wide label={say('Calculate using','हिसाब का आधार')} options={[['NET_RATE',say('Quantity × net rate','मात्रा × नेट रेट')],['FINAL_AMOUNT',say('Entered line amount','लाइन राशि')]]} value={row.input_mode} change={v=>linePatch(i,'input_mode',v)}/>
        <label><input type="checkbox" checked={!!row.gst_included} onChange={e=>linePatch(i,'gst_included',e.target.checked)}/> {say('GST included','GST शामिल')}</label>
        <label><input type="checkbox" checked={!!row.needs_review} onChange={e=>linePatch(i,'needs_review',e.target.checked)}/> {say('Needs review','जाँच ज़रूरी')}</label>
        <Field wide label={say('Note','नोट')} value={row.note} change={v=>linePatch(i,'note',v)}/>
        <button type="button" className="folio-back" onClick={()=>patch({items:bill.items.filter((_,j)=>i!==j)})}><Trash2 size={16}/>{say('Remove line','लाइन हटाएँ')}</button>
        </div></details>)}
      <button className="folio-back" type="button" onClick={()=>patch({items:[...bill.items,{...blankLine(),draftKey:crypto.randomUUID()}]})}><Plus size={16}/>{say('Add line','लाइन जोड़ें')}</button>
      <section className="folio-paper"><h3>{say('Reconcile totals','कुल मिलाएँ')}</h3><table className="folio-totals"><thead><tr><th></th><th>{say('Scanned','स्कैन')}</th><th>{say('Calculated','हिसाब')}</th></tr></thead><tbody>{moneyFields.map((k,i)=><tr key={k}><th>{[say('Taxable','कर योग्य'),say('Tax','कर'),say('Total','कुल')][i]}</th><td>{bill.totals?.[k]==null?'—':formatINR(bill.totals[k])}</td><td>{formatINR(calculated[i])}</td></tr>)}</tbody></table>
      {mismatch&&<label className="folio-warning"><AlertTriangle size={17}/><input type="checkbox" required checked={ack} onChange={e=>setAck(e.target.checked)}/>{say('Totals differ. Save the calculated amounts.','कुल अलग हैं। हिसाब वाली राशि सेव करें।')}</label>}
      </section><button className="folio-primary save-scan" type="submit" disabled={busy}><Check size={18}/>{busy?say('Saving…','सेव हो रहा है…'):say('Save bill','बिल सेव करें')}</button>
    </form>}
    {error&&<p role="alert" className="folio-warning">{error}</p>}
  </div>;
}
