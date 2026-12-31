// Change release with each app update. Scope caches to this Pages project.
const base = self.registration.scope;
const cacheName = 'gymlog:' + base + ':v7.8';
const assets = ['index.html','manifest.webmanifest','icon.png'].map(path => new URL(path,base).href);
self.addEventListener('install', event => event.waitUntil((async()=>{
  const files = await Promise.all(assets.map(async url=>{
    const response = await fetch(url,{cache:'reload'});
    if (!response.ok || response.redirected) throw Error('Missing app file');
    if (url===assets[0] && !(await response.clone().text()).includes('data-release="7.8"')) throw Error('Upload HTML first');
    return response;
  }));
  const cache = await caches.open(cacheName);
  await Promise.all(files.map((file,i)=>cache.put(assets[i],file)));
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())
    if(key.startsWith('gymlog:'+base+':') && key!==cacheName) await caches.delete(key);
  await clients.claim();
})()));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  url.search='';url.hash='';
  const key=url.href===base?assets[0]:url.href;
  if(!assets.includes(key))return;
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    const stored=await cache.match(key);
    if(stored)return stored;
    const live=await fetch(event.request);
    if(live.ok && !live.redirected)await cache.put(key,live.clone());
    return live;
  })());
});
self.addEventListener('message',e=>{
  if(e.data==='check')e.waitUntil((async()=>{
    const cache=await caches.open(cacheName);
    const present=await Promise.all(assets.map(url=>cache.match(url)));
    e.source.postMessage({offlineReady:present.every(Boolean)});
  })());
});
