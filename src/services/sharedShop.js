import db from './db.js';
import { BACKUP_TABLES, buildBackupPayload, deserializeAttachment } from './backupService.js';

const tables=BACKUP_TABLES.filter(name=>name!=='sync_meta');
const marker='shared-shop-sync-v1';
const key=(bucket,id)=>JSON.stringify([bucket,id]);
const pack = records => new Map(records.map(row=>[key(row.bucket,row.id),row.value]));
const canonical = value => Array.isArray(value) ? value.map(canonical) : value && typeof value==='object'
  ? Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])])) : value;
const recordValue = row => JSON.stringify(canonical(row));

export const sharedShopEnabled = import.meta.env.VITE_SHARED_SHOP === 'true';

export async function shopRequest(path, body) {
  const response=await fetch('/api/shop/'+path,{
    method:body===undefined?'GET':'POST',
    headers:body===undefined?{}:{'Content-Type':'application/json'},
    body:body===undefined?undefined:JSON.stringify(body),
    cache:'no-store',
    credentials:'same-origin',
    signal:AbortSignal.timeout(25000),
  });
  const data=await response.json();
  if(!response.ok) throw Object.assign(new Error(data.error || 'Cloud request failed'),{status:response.status});
  return data;
}

async function localSnapshot() {
  const {tables:data}=await buildBackupPayload();
  return new Map(tables.flatMap(bucket=>data[bucket].map(record=>[key(bucket,record.id),recordValue(record)])));
}

function isSeed(keyString,value) {
  const [bucket]=JSON.parse(keyString), row=JSON.parse(value);
  return bucket==='app_settings' || (bucket==='sellers' && row.is_cash_default) ||
    (bucket==='units' && row.is_system);
}

function makeChanges(local, previous, remote, isOwner, migrate, initialized) {
  const changes=[];
  for(const recordKey of new Set([...local.keys(),...previous.keys()])) {
    const [bucket,id]=JSON.parse(recordKey);
    if(bucket==='app_settings' && !isOwner) continue;
    const value=local.get(recordKey)??null;
    const prior=previous.get(recordKey)??null;
    const cloud=remote.get(recordKey)??null;
    if(!initialized && !migrate) continue;
    if(value===prior || value===cloud) continue;
    if(cloud!==prior) throw new Error('The same record was edited on two devices. Local changes are preserved. Export a backup before resolving the conflict.');
    changes.push({bucket,id,value});
  }
  return changes;
}

function nextBatch(changes) {
  const batch=[];
  let size=0;
  for(const change of changes){
    const bytes=new TextEncoder().encode(JSON.stringify(change)).length;
    if(bytes>1400000) throw new Error('A record is too large to sync. Your local copy is preserved.');
    if(batch.length>=40 || size+bytes>1400000) break;
    size+=bytes;
    batch.push(change);
  }
  return batch;
}

export async function syncSharedShop(role,{migrate=false}={}) {
  const state=await db.sync_meta.get(marker);
  if(state?.migrating && role!=='owner') throw new Error('Sign in as owner to finish uploading this device’s records.');
  const previous=new Map(state?.baseline || []);
  const before=await localSnapshot();
  let {revision,records}=await shopRequest('records');
  const remote=pack(records);
  if(!state && !migrate && [...before].some(([id,value])=>!isSeed(id,value))) {
    throw new Error('This browser has local records. Export them before connecting, or use this device for the first owner setup.');
  }
  if(migrate && role!=='owner') throw new Error('Sign in as owner to upload existing records.');
  if(!state && !migrate && !remote.size) throw new Error('Sign in as owner on the original device and upload its records first.');
  if(!state && migrate && remote.size) throw new Error('The shared shop already has records. Local records have been preserved.');
  const changes=makeChanges(before,previous,remote,role==='owner',migrate,!!state);
  while(changes.length){
    const batch=nextBatch(changes);
    ({revision}=await shopRequest('records',{revision,changes:batch}));
    for(const {bucket,id,value} of batch) remote.set(key(bucket,id),value);
    changes.splice(0,batch.length);
    // Persist accepted writes so that a partial network failure can be retried.
    const accepted=new Map(previous);
    for(const [id,value] of remote) if((before.get(id)??null)===value) accepted.set(id,value);
    await db.sync_meta.put({id:marker,baseline:[...accepted],migrating:!state || !!state.migrating});
  }
  const baseline=[...remote];
  await db.transaction('rw',...tables.map(bucket=>db.table(bucket)),db.sync_meta,async()=>{
    // Keep the comparison and writes in one transaction so that a foreground edit cannot be lost.
    const current=await db.constructor.waitFor(localSnapshot());
    for(const [id] of new Map([...before,...current])) {
      if(before.get(id)!==current.get(id)) throw new Error('Local changes detected. Sync will retry.');
    }
    if(!state && !migrate && remote.size) {
      for(const bucket of tables) await db.table(bucket).clear();
    }
    for(const [recordKey,value] of remote){
      if((state || migrate) && before.get(recordKey)===value) continue;
      const [bucket,id]=JSON.parse(recordKey);
      if(value===null) await db.table(bucket).delete(id);
      else {
        const row=JSON.parse(value);
        await db.table(bucket).put(bucket==='bill_attachments'?deserializeAttachment(row):row);
      }
    }
    await db.sync_meta.put({id:marker,baseline});
  });
}
