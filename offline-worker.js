// Keep only the public shell and the audio index. Model files have their own verified cache.
const cacheName='toefl-practice:shell-v1';
const home=self.registration.scope;
const manifest=home+'audio/manifest.json';
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  await cache.addAll([home,manifest]);
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url);
  if(req.method!=='GET')return;
  const clean=url.origin+url.pathname;
  const key=clean===manifest?manifest:req.mode==='navigate' && (clean===home||clean===home+'index.html')?home:null;
  if(!key)return;
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    try{
      const res=await fetch(req);
      if(res.ok && !res.redirected)await cache.put(key,res.clone()).catch(()=>{});
      return res;
    }catch(e){return await cache.match(key)||Response.error();}
  })());
});
