// Keeps what you have opened so it also works with a weak connection.
// Files with ?v= never change, so the saved copy is used. Everything else asks the network first.
const C='caw';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
const put=async(r,s)=>{try{const c=await caches.open(C),u=new URL(r.url);if(u.search)for(const k of await c.keys(r,{ignoreSearch:true}))if(k.url!==r.url)await c.delete(k);await c.put(r,s)}catch(e){}};
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin||r.headers.has('range'))return;
  if(u.searchParams.has('v'))e.respondWith((async()=>{const m=await caches.match(r);if(m)return m;const s=await fetch(r);if(s.ok)e.waitUntil(put(r,s.clone()));return s})());
  else e.respondWith((async()=>{try{const s=await fetch(r);if(s.ok)e.waitUntil(put(r,s.clone()));return s}catch(x){const m=await caches.match(r);if(m)return m;throw x}})())});
