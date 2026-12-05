const C='dm-v25';
const F=['./','./index.html','./app.css','./theme.css','./app.js','./pro.js','./pro2.js','./pro3.js','./pro4.js','./pro5.js','./pro6.js','./pro7.js','./zxing.min.js','./zxing-wasm.js','./scan-worker.js','./zxing_reader.wasm','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable-512.png','./apple-touch-icon.png','./favicon.ico','./fonts/cairo-arabic-wght-normal.woff2','./fonts/cairo-latin-wght-normal.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
/* الشبكة أولاً (لتصل التحديثات فوراً)، ثم النسخة المخزّنة عند انقطاع الإنترنت */
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp));}return res;})
    .catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match('./index.html'))));
});
