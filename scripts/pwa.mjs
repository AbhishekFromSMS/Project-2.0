import { readdir, writeFile, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const files = (await readdir('dist',{recursive:true,withFileTypes:true})).filter(e=>e.isFile() && e.name!=='sw.js').map(e=>(e.parentPath+'/'+e.name).replace(/^.*?dist\//,'/')).sort();
const hash=createHash('sha256');
for (const file of files) hash.update(await readFile('dist'+file));
const cache='shop-pwa-'+hash.digest('hex').slice(0,16);
await writeFile('dist/sw.js',`
const CACHE=${JSON.stringify(cache)}, FILES=${JSON.stringify(files)};
self.addEventListener('install', event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate', event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('shop-pwa-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch', event=>{
  const u=new URL(event.request.url);
  if(event.request.method!=='GET'||u.origin!==location.origin)return;
  const key=event.request.mode==='navigate'?'/index.html':u.pathname;
  if(FILES.includes(key))event.respondWith(caches.open(CACHE).then(c=>c.match(key)).then(r=>r||fetch(event.request)));
});`);
