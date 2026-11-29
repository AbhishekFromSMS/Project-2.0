const buckets = new Set(['sellers','units','products','companies','categories','purchase_bills',
  'bill_items','product_price_history','bill_attachments','app_settings']);
const encode = value => new TextEncoder().encode(value);
const hex = bytes => Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2,'0')).join('');
const digest = value => crypto.subtle.digest('SHA-256',encode(value));
const equal = async (left,right) => {
  const [a,b] = await Promise.all([digest(left),digest(right)]);
  return crypto.subtle.timingSafeEqual(a,b);
};
const verifier = async (secret, pepper, salt = crypto.randomUUID()) => {
  const key = await crypto.subtle.importKey('raw',encode(pepper),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  return salt + ':' + hex(await crypto.subtle.sign('HMAC',key,encode(salt + ':' + secret)));
};
const verify = async (secret, pepper, stored) => equal(await verifier(secret,pepper,stored.split(':')[0]),stored);
const validPins = ({staff,owner}) => typeof staff === 'string' && typeof owner === 'string'
  && /^\d{4}$/.test(staff) && /^\d{4}$/.test(owner) && staff !== owner;
const normalize = value => typeof value === 'string' ? value.trim().normalize('NFKC').toLowerCase() : '';
const json = (data,status=200,headers={}) => Response.json(data,{status,headers:{'Cache-Control':'no-store',...headers}});
const fail = (error,status=400) => json({error},status);
const limit = 1500000;
async function readBody(request) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error('Missing request body');
  const decoder = new TextDecoder();
  let size=0, raw='';
  while (true) {
    const {done,value}=await reader.read();
    if (done) break;
    size+=value.length;
    if(size>limit){await reader.cancel();throw new Error('Request too large');}
    raw+=decoder.decode(value,{stream:true});
  }
  return JSON.parse(raw+decoder.decode());
}
async function handle(request,env,url) {
  const db=env.SHOP_DB;
  if(!db || !env.SHOP_PEPPER) return fail('Shared shop is unavailable',503);
  const sql=(query,...args)=>db.prepare(query).bind(...args);
  const now=Date.now();
  const path=url.pathname.slice('/api/shop/'.length);
  if(request.method!=='GET' && request.headers.get('Origin')!==url.origin) return fail('Invalid origin',403);
  const config=await sql('SELECT * FROM shop_auth WHERE id=1').first();
  if(path==='status' && request.method==='GET') return json({configured:!!config,question:config?.question});
  const cookie=request.headers.get('Cookie')?.match(/(?:^|; )__Host-shop_session=([\w-]+)/)?.[1];
  const token=cookie ? hex(await digest(cookie)) : '';
  const session=token && await sql('SELECT role FROM shop_sessions WHERE token=? AND generation=? AND expires>?',token,config?.generation??'',now).first();
  if(path==='logout' && request.method==='POST') {
    if(token) await sql('DELETE FROM shop_sessions WHERE token=?',token).run();
    return json({},200,{'Set-Cookie':'__Host-shop_session=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0'});
  }
  if(['setup','login','reset','change'].includes(path) && request.method==='POST') {
    if(path==='change' && session?.role!=='owner') return fail('Owner login required',403);
    const ip=request.headers.get('CF-Connecting-IP') || 'unknown';
    const attempts=await db.batch(['ip:'+ip+':'+path,'global:'+path].map((scope,index)=>{
      const cutoff=now-(index?3600000:900000);
      return sql(
      'INSERT INTO shop_attempts VALUES (?,?,1) ON CONFLICT(scope) DO UPDATE SET attempts=CASE WHEN start<? THEN 1 ELSE min(attempts+1,1000) END,start=CASE WHEN start<? THEN ? ELSE start END RETURNING attempts',
      scope,now,cutoff,cutoff,now);
    }));
    if(attempts[0].results[0].attempts>6 || attempts[1].results[0].attempts>12) return fail('Too many attempts. Try again later.',429);
    const body=await readBody(request);
    const pepper=env.SHOP_PEPPER;
    if(path==='login'){
      if(!config || !['owner','staff'].includes(body.role) || typeof body.pin!=='string' || !/^\d{4}$/.test(body.pin)
        || !await verify(body.pin,pepper,config[body.role])) return fail('Incorrect PIN',401);
      const key=crypto.randomUUID()+crypto.randomUUID();
      await db.batch([
        sql('DELETE FROM shop_sessions WHERE expires<=? OR token=?',now,token),
        sql('INSERT INTO shop_sessions VALUES (?,?,?,?)',hex(await digest(key)),body.role,config.generation,now+12*3600000),
      ]);
      return json({role:body.role},200,{'Set-Cookie':'__Host-shop_session='+key+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=43200'});
    }
    if(!validPins(body)) return fail('Enter two different 4-digit PINs.');
    const generation=crypto.randomUUID();
    const [staff,owner]=await Promise.all([verifier(body.staff,pepper),verifier(body.owner,pepper)]);
    if(path==='setup'){
      if(config) return fail('Shop already configured',409);
      if(!env.SHOP_SETUP_CODE || typeof body.setupCode!=='string' || !await equal(body.setupCode,env.SHOP_SETUP_CODE)) return fail('Incorrect setup code',403);
      const question=typeof body.question==='string' ? body.question.trim() : '';
      const answer=normalize(body.answer);
      if(question.length<8 || question.length>160 || answer.length<12 || answer.length>200) return fail('Use a security question and a private answer of at least 12 characters.');
      const result=await sql('INSERT OR IGNORE INTO shop_auth VALUES (1,?,?,?,?,?)',staff,owner,question,await verifier(answer,pepper),generation).run();
      if(!result.meta.changes) return fail('Shop already configured',409);
    } else {
      if(!config || (path==='reset' && !await verify(normalize(body.answer),pepper,config.answer))) return fail('Incorrect security answer',403);
      if(path==='change' && !await verify(String(body.currentPin??''),pepper,config.owner)) return fail('Incorrect owner PIN',403);
      const result=await sql('UPDATE shop_auth SET staff=?, owner=?, generation=? WHERE id=1 AND generation=?',staff,owner,generation,config.generation).run();
      if(!result.meta.changes) return fail('PINs changed. Reload and try again.',409);
    }
    return json({configured:true});
  }
  if(!session) return fail('Sign in to the shared shop',401);
  if(path==='session' && request.method==='GET') return json(session);
  if(path==='records' && request.method==='GET') {
    const [rev,data]=await db.batch([
      sql('SELECT revision FROM shop_revision WHERE id=1'),
      sql('SELECT bucket,id,value FROM shop_records ORDER BY bucket,id'),
    ]);
    return json({revision:rev.results[0].revision,records:data.results});
  }
  if(path==='records' && request.method==='POST') {
    const {revision,changes}=await readBody(request);
    if(typeof revision!=='string' || !Array.isArray(changes) || !changes.length || changes.length>40) return fail('Invalid sync batch');
    const next=crypto.randomUUID();
    const statements=[sql('UPDATE shop_revision SET revision=? WHERE id=1 AND revision=? AND EXISTS(SELECT 1 FROM shop_auth WHERE generation=?)',next,revision,config.generation)];
    for(const {bucket,id,value} of changes) {
      if(!buckets.has(bucket) || typeof id!=='string' || !id || id.length>200 || (value!==null && typeof value!=='string')) return fail('Invalid record');
      if(bucket==='app_settings' && session.role!=='owner') return fail('Owner login required to sync settings',403);
      if(value!==null && JSON.parse(value)?.id!==id) return fail('Invalid record identity');
      statements.push(sql('INSERT INTO shop_records SELECT ?,?,?,? WHERE (SELECT revision FROM shop_revision WHERE id=1)=? ON CONFLICT(bucket,id) DO UPDATE SET value=excluded.value,version=excluded.version',bucket,id,value,next,next));
    }
    const [result]=await db.batch(statements);
    return result.meta.changes ? json({revision:next}) : fail('Another device saved changes. Sync will retry.',409);
  }
  return fail('Not found',404);
}
export default {
  async fetch(request,env) {
    const url=new URL(request.url);
    if(!url.pathname.startsWith('/api/shop/')) return env.ASSETS.fetch(request);
    try {return await handle(request,env,url);}
    catch {return fail('Shared shop request failed. Try again.',500);}
  },
};
