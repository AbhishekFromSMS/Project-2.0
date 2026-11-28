import { useRef, useState } from 'react';
import { ArrowLeft, FileUp, ClipboardPaste, ChevronDown, Check, AlertTriangle, Trash2, Plus } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';
import { db, useAppData } from '../../context/AppDataContext';
import { useToast } from '../../components/ui/Toast';
import BillDetailModal from '../bills/BillDetailModal';
import { compressBillImage } from '../../services/imageService';
import { checkImportDuplicate, fingerprintImportBill, matchImportProduct, validImportConversion, importScannedBills, validateScannedBillsPayload } from '../../services/scannedBillsImportService';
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
  const {refreshData, units:catalog, products, sellers, purchaseBills, billItems}=useAppData();
  const {toast}=useToast();
  const file=useRef(null), saving=useRef(false);
  const [source,setSource]=useState(''), [batch,setBatch]=useState([]), [current,setCurrent]=useState(0);
  const [error,setError]=useState(''), [busy,setBusy]=useState(false), [ack,setAck]=useState(false);
  const [duplicate,setDuplicate]=useState(null), [viewDuplicate,setViewDuplicate]=useState(false);
  const [confirm,setConfirm]=useState(false), [unitEditor,setUnitEditor]=useState(null);
  const bill=batch[current];
  const patch=b=>{setAck(false);setBatch(list=>list.map((old,i)=>i===current?{...old,...b}:old));};
  const amountSource = bill?.amount_source || 'SCANNED_TOTAL';
  const sourceLabel = amountSource === 'CALCULATED'
    ? say('Recalculate from line inputs', 'लाइन इनपुट से फिर हिसाब')
    : amountSource === 'SCANNED_TAXABLE'
      ? say('Use scanned net amounts + GST', 'स्कैन किया नेट अमाउंट + GST')
      : say('Use scanned invoice total', 'स्कैन किए बिल का कुल');
  const units = catalog.map(unit=>[unit.symbol, unit.name || unit.symbol]);
  async function load(raw, sourceFile) {
    setDuplicate(null);
    setBusy(true);
    try {
      const parsed=validateScannedBillsPayload(raw.trim().replace(/^\uFEFF/,''));
      const checks = await Promise.all(parsed.bills.map(b => checkImportDuplicate(b,purchaseBills,sellers)));
      if (checks.some(Boolean)) {setDuplicate(checks.find(Boolean));setError('Duplicate blocked. Review the existing bill.');return;}
      const sessionId = crypto.randomUUID();
      const drafts=await Promise.all(parsed.bills.map(async b=>{
        const rawTotals=b.totals || {};
        const totals={
          total_taxable:Number(rawTotals.total_taxable ?? rawTotals.taxable ?? 0),
          total_tax:Number(rawTotals.total_tax ?? rawTotals.tax ?? 0),
          total_amount:Number(rawTotals.total_amount ?? rawTotals.total ?? 0),
        };
        return {...b, audit:{source:parsed,originalBill:b, originalFingerprint:await fingerprintImportBill(b),sessionId,fileName:sourceFile?.name ?? null,fileType:sourceFile?.name.toLowerCase().endsWith('.txt') ? 'txt' : sourceFile ? 'json' : 'paste'},bill_type:b.bill_type === 'GST' ? 'GST' : 'NON_GST',seller:{...b.seller},
          discount:b.discount??0,amount_source:b.amount_source || 'SCANNED_TOTAL',totals,
          items:b.items.map(row=>({...blankLine(),...row,
            imported_product_name:row.name,
            rate:row.rate ?? row.list_rate ?? row.gross_rate ?? '',
            deal_percent:row.deal_percent ?? row.deal ?? 0,
            discount_percent:row.discount_percent ?? row.disc_percent ?? row.disc ?? 0,
            net_amount:row.net_amount ?? row.entered_amount ?? '',
            aliases:Array.isArray(row.aliases)?row.aliases:[],draftKey:crypto.randomUUID()
          }))};
      }));
      setBatch(drafts);setCurrent(0);setAck(false);setError('');window.scrollTo(0,0);
    } catch(e){setError(e.message);} finally {setBusy(false);}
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
  const scannedNetPlusTax=Number((scannedTaxable+scannedTax).toFixed(2));
  const selected=amountSource==='CALCULATED'
    ? calculated
    : [scannedTaxable, scannedTax, amountSource==='SCANNED_TAXABLE' ? scannedNetPlusTax : scannedInvoiceTotal];
  const mismatch=bill&&moneyFields.some((k,i)=>Math.round(Number(scanned?.[k]||0)*100)!==Math.round(calculated[i]*100));
  async function createUnit() {
    const {index,key,value} = unitEditor;
    const symbol = value.trim().toLowerCase();
    if (!/^[a-z0-9_-]{1,20}$/.test(symbol)) {setError('Use a unit symbol with 1–20 letters, digits, underscores or hyphens.');return;}
    try {
      const now = new Date().toISOString();
      await db.transaction('rw',db.units,async()=>{
        const existing = await db.units.where('symbol').equals(symbol).first();
        if (!existing || existing.is_deleted) await db.units.put({
          id:existing?.id || crypto.randomUUID(),symbol,name:symbol,created_at:existing?.created_at || now,
          updated_at:now,synced:false,is_deleted:false
        });
      });
      await refreshData();
      linePatch(index,key,symbol);
      setUnitEditor(null);setError('');
    } catch(e){setError(e.message);}
  }
  async function attachPhoto(file) {
    if(!file)return;
    setBusy(true);
    try {
      const photo = await compressBillImage(file);
      URL.revokeObjectURL(photo.previewUrl);
      patch({photo, photoName:file.name});setError('');
    } catch(e){setError(e.message);} finally{setBusy(false);}
  }
  function reviewFinal(e) {
    e.preventDefault();
    if(!bill.items.length || bill.items.some(row=>!validImportConversion(row,catalog))) {
      setError('Add items and resolve missing units or invalid conversions.');return;
    }
    if(bill.items.some(row=>!row.match_choice && !(matchImportProduct(row,products,bill.seller)?.confidence>=90))){
      setError('Confirm the product choice for every unresolved item.');return;
    }
    setError('');setConfirm(true);
  }
  async function save(skipPhoto=false) {
    if(saving.current || (!bill.photo && !skipPhoto))return;
    if(!bill.items.length){setError(say('Add a line item.','एक आइटम जोड़ें।'));return;}
    saving.current=true;setBusy(true);setError('');
    try{
      const result=await importScannedBills({format:'ShopTracker-ScannedBills',version:1,bills:[{...bill,amount_source:amountSource,scanned_totals:scanned,items:bill.items.map(row=>({...row,match_confidence:matchImportProduct(row,products.filter(p=>!row.match_choice || p.id===row.match_choice),bill.seller)?.confidence ?? null}))}]},{...bill.audit,photo:bill.photo,skipPhoto});
      if(!result.importedCount){setConfirm(false);setDuplicate(result.duplicate || null);setError(say('This seller, invoice number and date are already in the register.','इस विक्रेता का यह बिल पहले से दर्ज है।'));return;}
      setConfirm(false);await refreshData();toast.success(say('Bill saved','बिल सेव हो गया'));
      const remaining=batch.filter((_,i)=>i!==current);setBatch(remaining);setCurrent(0);setAck(false);window.scrollTo(0,0);
      if(!remaining.length)onSaved();
    }catch(e){setError(e.message);}finally{saving.current=false;setBusy(false);}
  }
  function back(){if(!bill||window.confirm(say('Discard the remaining scanned drafts?','बचे हुए ड्राफ्ट हटाएँ?')))onClose();}
  return <div className="folio-editor">
    <button className="folio-back" disabled={busy} onClick={back}><ArrowLeft size={17}/>{say('Manual entry','मैनुअल एंट्री')}</button>
    <header className="scan-head">
      <div><span className="scan-kicker">{bill?say('SCANNED PURCHASE','स्कैन की गई खरीद'):say('BILL IMPORT','बिल इम्पोर्ट')}</span><h2>{bill?say('Review bill','बिल जाँचें'):say('Import a bill','बिल इम्पोर्ट करें')}</h2>{bill&&<p>{bill.seller?.name || say('Supplier pending','विक्रेता बाकी है')} · {bill.bill_number || say('No invoice number','बिना बिल नंबर')}</p>}</div>
      {bill&&<div className="scan-total"><small>{say('Saving','सेव होगा')}</small><strong>{formatINR(selected[2])}</strong><span>{sourceLabel}</span></div>}
    </header>
    {!bill ? <section className="folio-paper">
      <h3>{say('Scanned invoice JSON','स्कैन किए बिल का JSON')}</h3>
      <p>{say('Open a ShopTracker-ScannedBills v1 file or paste its text. You can edit every line before saving.','ShopTracker-ScannedBills v1 फ़ाइल चुनें या टेक्स्ट पेस्ट करें। सेव करने से पहले हर लाइन बदल सकते हैं।')}</p>
      <input ref={file} type="file" hidden accept=".json,application/json,text/plain" onChange={async e=>{const f=e.target.files?.[0];e.target.value='';if(f)try{await load(await f.text(),f);}catch(err){setError(err.message);}}}/>
      <button type="button" className="folio-file" onClick={()=>file.current.click()}><FileUp/>{say('Choose JSON file','JSON फ़ाइल चुनें')}</button>
      <label className="folio-field"><span>{say('Or paste JSON text','या JSON टेक्स्ट पेस्ट करें')}</span><textarea rows={7} spellCheck={false} value={source} onChange={e=>setSource(e.target.value)} placeholder={'{"format": "ShopTracker-ScannedBills", …}'}/></label>
      <button className="folio-primary" disabled={busy || !source.trim()} onClick={()=>load(source)}><ClipboardPaste size={17}/>{say('Fill bill form','बिल फ़ॉर्म भरें')}</button>
    </section> : <form onSubmit={reviewFinal} onInvalidCapture={e=>{const line=e.target.closest("details");if(line)line.open=true;}}>
      {batch.length>1&&<Field label={say('Draft to review','ड्राफ्ट चुनें')} value={current} options={batch.map((b,i)=>[i,(i+1)+'. '+(b.bill_number||b.seller?.name||'—')])} change={v=>{setCurrent(Number(v));setAck(false);setError('');}}/>}
      <section className="folio-paper">
        <h3>{bill.photo ? 'Original bill photo attached' : 'Missing Photo'}</h3>
        <label className="folio-field"><span>{bill.photoName || 'Attach original bill photo'}</span>
          <input type="file" accept="image/*" disabled={busy} onChange={e=>void attachPhoto(e.target.files?.[0])}/>
        </label>
      </section>
      <section className="folio-paper"><h3>{say('Invoice details','बिल की जानकारी')}</h3><div className="folio-grid">
      <Field label={say('Bill type','बिल प्रकार')} options={[['NON_GST',say('Non-GST','बिना GST')],['GST','GST']]} value={bill.bill_type} change={v=>patch({bill_type:v})}/>
      <Field label={say('Invoice date','बिल की तारीख')} type="date" required value={bill.bill_date} change={v=>patch({bill_date:v})}/>
      <Field label={say('Invoice number','बिल नंबर')} required={bill.bill_type==='GST'} value={bill.bill_number} change={v=>patch({bill_number:v})}/>
      <Field label={say('Discount ₹','छूट ₹')} type="number" required value={bill.discount} change={v=>patch({discount:v})}/>
      {Object.entries({name:say('Seller','विक्रेता'),phone:say('Phone','फ़ोन'),gstin:'GSTIN',address:say('Address','पता')}).map(([k,label])=><Field key={k} label={label} required={k==='name'&&bill.bill_type==='GST'} value={bill.seller[k]} change={v=>patch({seller:{...bill.seller,[k]:v}})}/>)}
      </div></section>
      <div className="folio-section"><h3>{say('Line items','आइटम')}</h3><span>{bill.items.length}</span></div>
      {bill.items.map((row,i)=>{
        const match = matchImportProduct(row,products,bill.seller);
        const status = row.match_choice === 'new' ? 'New Product' : row.match_choice || match?.confidence >= 90 ? 'Matched' : match?.confidence >= 60 ? 'Needs Confirmation' : 'New Product';
        const unitStatus = [row.unit_symbol,row.base_unit].some(symbol=>!catalog.some(unit=>unit.symbol===symbol)) ? 'Unit Missing' : !validImportConversion(row,catalog) ? 'Invalid Conversion' : '';
        return <details key={row.draftKey} className="folio-line" open={undefined}><summary>
        <span className="line-no">{String(i+1).padStart(2,'0')}</span><span><b>{row.name||say('New item','नया आइटम')}</b><small>{status}{unitStatus && ' · '+unitStatus} · {row.qty} {row.unit_symbol} · GST {row.tax_rate}% {row.needs_review&&' · ⚑ '+say('Check','जाँचें')}</small></span><strong>{formatINR(amountSource === 'CALCULATED' ? (calculatedTotals?.calculatedItems?.[i]?.lineTotal || 0) : (Number(row.net_amount ?? row.entered_amount)||0))}</strong><ChevronDown size={16}/></summary>
        <div className="folio-grid">{row.needs_review&&row.note&&<p className="folio-warning wide">{row.note}</p>}
        <Field wide label={say('Product name','सामान का नाम')} required value={row.name} change={v=>linePatch(i,'name',v)}/>
        <p className="wide">Imported name: {row.imported_product_name || row.name}</p>
        <Field wide label={'Product match' + (match?.confidence ? ' · '+match.confidence+'%' : '')}
          value={row.match_choice || ''} change={v=>linePatch(i,'match_choice',v)}
          options={[[ '', match?.confidence>=90 ? 'Auto-link: '+match.product.name : 'Choose a product' ],
            ['new','Create New Product'],...products.map(p=>[p.id,(p.id===match?.product.id?'Suggested · ':'')+p.name])]} />
        <Field wide label={say('Aliases (comma separated)','दूसरे नाम (कॉमा से अलग)')} value={row.aliases.join(', ')} change={v=>linePatch(i,'aliases',v.split(',').map(a=>a.trimStart()))}/>
        {Object.entries({qty:say('Quantity','मात्रा'),rate:say('Rate before deal ₹','डील से पहले रेट ₹'),deal_percent:say('Deal %','डील %'),discount_percent:say('Discount %','डिस्काउंट %'),net_rate:say('Net column ₹','नेट कॉलम ₹'),net_amount:say('Net amount ₹','नेट अमाउंट ₹'),tax_rate:'GST %',mrp:'MRP ₹'}).map(([k,label])=><Field key={k} label={label} type="number" positive={k==='qty'} required={k!=='rate'} value={row[k]} change={v=>linePatch(i,k,v)}/>)}
        {['unit_symbol','base_unit'].map(key=><Field key={key} label={key==='unit_symbol'?'Unit':'Base unit'} value={row[key]}
          options={[...(!units.some(([symbol])=>symbol===row[key]) ? [[row[key],row[key]+' · missing']] : []),...units,['+','+ Create New Unit']]}
          change={value=>value==='+'?setUnitEditor({index:i,key,value:''}):linePatch(i,key,value)}/>)}
        <Field label="Conversion ratio" type="number" positive required value={row.conversion_ratio} change={v=>linePatch(i,'conversion_ratio',v)}/>
        {amountSource === 'CALCULATED' && <Field wide label={say('Calculate using','हिसाब का आधार')} options={[['NET_RATE',say('Quantity × net rate','मात्रा × नेट रेट')],['FINAL_AMOUNT',say('Entered line amount','लाइन राशि')]]} value={row.input_mode} change={v=>linePatch(i,'input_mode',v)}/>}
        <p className="scan-formula wide">{row.rate ? `${row.rate} × ${row.qty} × (1 − ${row.deal_percent||0}% deal) × (1 − ${row.discount_percent||0}% discount) = ${formatINR(row.net_amount ?? row.entered_amount)}` : say('No deal formula supplied; using the scanned net amount.','Deal formula नहीं मिला, इसलिए scanned net amount लिया जा रहा है।')}</p>
        <label><input type="checkbox" checked={!!row.gst_included} onChange={e=>linePatch(i,'gst_included',e.target.checked)}/> {say('GST included','GST शामिल')}</label>
        <label><input type="checkbox" checked={!!row.needs_review} onChange={e=>linePatch(i,'needs_review',e.target.checked)}/> {say('Needs review','जाँच ज़रूरी')}</label>
        <Field wide label={say('Note','नोट')} value={row.note} change={v=>linePatch(i,'note',v)}/>
        <button type="button" className="folio-back" onClick={()=>patch({items:bill.items.filter((_,j)=>i!==j)})}><Trash2 size={16}/>{say('Remove line','लाइन हटाएँ')}</button>
        </div></details>})}
      <button className="folio-back" type="button" onClick={()=>patch({items:[...bill.items,{...blankLine(),draftKey:crypto.randomUUID()}]})}><Plus size={16}/>{say('Add line','लाइन जोड़ें')}</button>
      <section className="scan-reconcile">
        <div className="scan-section-title"><div><span className="scan-kicker">{say('CONTROL TOTALS','कुल मिलान')}</span><h3>{say('Choose what this bill will save','सेव करने वाली राशि चुनें')}</h3></div><span className="scan-badge">{formatINR(selected[2])}</span></div>
        <div className="scan-total-grid"><div><span>{say('Taxable','कर योग्य')}</span><b>{formatINR(scannedTaxable)}</b></div><div><span>{say('GST / Tax','GST / टैक्स')}</span><b>{formatINR(scannedTax)}</b></div><div><span>{say('Scanned total','स्कैन किया कुल')}</span><b>{formatINR(scannedInvoiceTotal)}</b></div></div>
        <div className="scan-choice-row">
          <label className={amountSource==='SCANNED_TOTAL'?'is-picked':''}><input type="radio" name="amount-source" checked={amountSource==='SCANNED_TOTAL'} onChange={()=>patch({amount_source:'SCANNED_TOTAL'})}/><span><b>{say('Scanned invoice total','स्कैन किए बिल का कुल')}</b><small>{say('Preserve the invoice total exactly','बिल का कुल जैसा है वैसा सेव करें')}</small></span></label>
          <label className={amountSource==='SCANNED_TAXABLE'?'is-picked':''}><input type="radio" name="amount-source" checked={amountSource==='SCANNED_TAXABLE'} onChange={()=>patch({amount_source:'SCANNED_TAXABLE'})}/><span><b>{say('Scanned net + GST','स्कैन नेट + GST')}</b><small>{say('Use line net amounts and scanned tax','लाइन नेट अमाउंट और स्कैन टैक्स लें')}</small></span></label>
          <label className={amountSource==='CALCULATED'?'is-picked':''}><input type="radio" name="amount-source" checked={amountSource==='CALCULATED'} onChange={()=>patch({amount_source:'CALCULATED'})}/><span><b>{say('Recalculate from rows','लाइन से फिर हिसाब')}</b><small>{say('Use quantity, rate and deal fields','मात्रा, रेट और डील से हिसाब')}</small></span></label>
        </div>
        <table className="folio-totals"><thead><tr><th></th><th>{say('Scanned','स्कैन')}</th><th>{say('Calculated','हिसाब')}</th><th>{say('Saving','सेव')}</th></tr></thead><tbody>{moneyFields.map((k,i)=><tr key={k}><th>{[say('Taxable','कर योग्य'),say('Tax','कर'),say('Total','कुल')][i]}</th><td>{formatINR([scannedTaxable,scannedTax,scannedInvoiceTotal][i])}</td><td>{formatINR(calculated[i])}</td><td><b>{formatINR(selected[i])}</b></td></tr>)}</tbody></table>
        {amountSource==='CALCULATED'&&mismatch&&<label className="folio-warning"><AlertTriangle size={17}/><input type="checkbox" required checked={ack} onChange={e=>setAck(e.target.checked)}/>{say('The calculated result differs from the invoice. I want to save the calculated values.','हिसाब बिल से अलग है। मैं calculated value सेव करना चाहता हूँ।')}</label>}
        {amountSource!=='CALCULATED'&&mismatch&&<p className="scan-note">{say('The line maths differs slightly because the invoice rounds each line. The selected scanned values will be saved.','हर लाइन की rounding के कारण line maths थोड़ी अलग है। चुनी हुई scanned राशि सेव होगी।')}</p>}
      </section><button className="folio-primary save-scan" type="submit" disabled={busy}><Check size={18}/>{busy?say('Saving…','सेव हो रहा है…'):say('Review & confirm','जाँचें और पुष्टि करें')}</button>
    </form>}
    {unitEditor&&<section className="folio-paper" role="dialog" aria-label="Create new unit">
      <Field label="New unit symbol" value={unitEditor.value} change={value=>setUnitEditor({...unitEditor,value})}/>
      <button className="folio-primary" onClick={()=>void createUnit()}>Create New Unit</button>
      <button className="folio-back" onClick={()=>setUnitEditor(null)}>Cancel</button>
    </section>}
    {confirm&&bill&&<section className="folio-paper" role="dialog" aria-label="Final confirmation">
      <h3>Final confirmation · {formatINR(selected[2])}</h3>
      {bill.photo ? <button className="folio-primary" disabled={busy} onClick={()=>void save()}>Save Bill</button> :
        <><p>Missing Photo · Saving will mark verification incomplete.</p>
        <button className="folio-primary" disabled={busy} onClick={()=>void save(true)}>Skip Photo &amp; Save</button></>}
      <button className="folio-back" disabled={busy} onClick={()=>setConfirm(false)}>Back to verification</button>
    </section>}
    {duplicate&&<section className="folio-paper"><b>Duplicate Blocked</b>
      <p>{duplicate.seller_snapshot?.name} · {duplicate.bill_number} · {duplicate.bill_date} · {formatINR(duplicate.total_amount)}</p>
      <button className="folio-primary" onClick={()=>setViewDuplicate(true)}>View Existing Bill</button>
      <BillDetailModal bill={duplicate} items={billItems.filter(item=>item.bill_id===duplicate.id)}
        isOpen={viewDuplicate} onClose={()=>setViewDuplicate(false)}/>
    </section>}
    {error&&<p role="alert" className="folio-warning">{error}</p>}
  </div>;
}
