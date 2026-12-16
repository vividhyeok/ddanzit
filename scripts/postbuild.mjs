import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name).replaceAll('\\','/')]);}
const files=walk('dist').filter(p=>!p.endsWith('/sw.js')).map(p=>p.slice(5));
const version=crypto.createHash('sha256');version.update(fs.readFileSync(new URL(import.meta.url)));for(const f of files){version.update(f);version.update(fs.readFileSync(`dist/${f}`));}
const prefix='ddanjit-static-';const cache=prefix+version.digest('hex').slice(0,12);
fs.writeFileSync('dist/sw.js',`const CACHE=${JSON.stringify(cache)},PREFIX=${JSON.stringify(prefix)},FILES=${JSON.stringify(['./',...files.map(f=>'./'+f)])};
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));});
// Activate after the new cache is ready. Existing pages stay open until their next navigation.
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;e.respondWith(caches.open(CACHE).then(async c=>{if(e.request.mode==='navigate'){try{return await fetch(e.request,{cache:'no-cache'});}catch{return await c.match('./',{ignoreVary:true})||Response.error();}}const cached=await c.match(e.request,{ignoreVary:true});return cached||fetch(e.request);}));});`);
console.log(`Precached ${files.length} same-origin static files (${cache}).`);
