// Cho app mở được khi mất mạng. Trang luôn ưu tiên bản mới trên mạng, thư viện nặng thì giữ bản đã tải.
// Đổi thư viện trong pdfjs/ hoặc ocr/ thì tăng số ở LIB.
const PAGE="page-v1",LIB="lib-v1",FILES=["./","vietqr.js","qr/jsQR.js","manifest.webmanifest","icons/icon-192.png","icons/icon-180.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(PAGE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>/^(page|lib)-v/.test(n)&&n!==PAGE&&n!==LIB).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin)return;
  const nav=e.request.mode==="navigate",id=nav?new URL("./",self.registration.scope).href:u.origin+u.pathname;
  if(/\/(pdfjs|ocr)\//.test(u.pathname)) return e.respondWith((async()=>{
    const c=await caches.open(LIB),old=await c.match(id);if(old)return old;
    const r=await fetch(e.request);if(r.ok)await c.put(id,r.clone());return r})());
  if(nav&&!/\/(index\.html)?$/.test(u.pathname)) return;
  const net=(async()=>{const r=await fetch(u.origin+u.pathname,{cache:"no-cache"});if(r.ok)await (await caches.open(PAGE)).put(id,r.clone());return r})();
  e.waitUntil(net.catch(()=>{}));
  e.respondWith((async()=>{
    const old=await (await caches.open(PAGE)).match(id);if(!old)return net;
    // Mạng chậm quá 3 giây thì mở bản đã lưu.
    return Promise.race([net.catch(()=>old),new Promise(r=>setTimeout(()=>r(old),3000))])})());
});
