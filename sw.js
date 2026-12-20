const CACHE='daily-duas-v18';
const FILES=["./", "index.html", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "audio/112.mp3", "audio/113.mp3", "audio/114.mp3", "audio/2-201.mp3", "audio/2-255.mp3", "audio/2-285.mp3", "audio/2-286.mp3", "audio/a33.mp3", "audio/antassalam.mp3", "audio/astaghfir1.mp3", "audio/bismillah.mp3", "audio/eat.mp3", "audio/evening-full.m4a", "audio/fatimah.mp3", "audio/h33.mp3", "audio/hasbi.mp3", "audio/home2.mp3", "audio/kalimat.mp3", "audio/kid-001.m4a", "audio/kid-103.m4a", "audio/kid-108.m4a", "audio/kid-110.m4a", "audio/kid-eat.m4a", "audio/kid-parents.m4a", "audio/kid-sal1.m4a", "audio/kid-sal2.m4a", "audio/kid-sal3.m4a", "audio/kid-toilet-in.m4a", "audio/morning-full.m4a", "audio/radhitu.mp3", "audio/s33.mp3", "audio/sayyid-istighfar.mp3", "audio/sleep.mp3", "audio/subhan100.mp3", "audio/tahlil.mp3", "audio/tahlil-salah.mp3", "audio/wake1.mp3"];
const FONT_CSS='https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Amiri+Quran&family=Manrope:wght@400;600;800&display=swap';
const saveFonts=c=>fetch(FONT_CSS).then(r=>{if(!r.ok)throw 0;return c.put(FONT_CSS,r.clone()).then(()=>r.text())})
  .then(css=>Promise.all([...css.matchAll(/url\((https:[^)]+)\)/g)].map(m=>fetch(m[1]).then(f=>f.ok&&c.put(m[1],f)).catch(()=>{})))).catch(()=>{});
// Save each file on its own: one missing or failed file must never block the update or the rest of the offline files.
const saveAll=c=>Promise.allSettled(FILES.map(f=>fetch(f,{cache:'reload'}).then(r=>{if(r.ok)return c.put(f,r);throw new Error(f)})));
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['./','index.html']).then(()=>saveAll(c)).then(()=>saveFonts(c))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  // The app page itself: always try the newest copy first (so updates show at once), fall back to the saved copy when offline or slow.
  const u=new URL(r.url);
  if(u.origin===location.origin&&(r.mode==='navigate'||/\/(index\.html)?$/.test(u.pathname))){
    const net=fetch(r.url.split('?')[0].split('#')[0],{cache:'no-store'}).then(res=>{if(res.ok){const a=res.clone(),b=res.clone();caches.open(CACHE).then(c=>Promise.all([c.put('index.html',a),c.put('./',b)]))}return res});
    e.respondWith(Promise.race([net,new Promise((_,no)=>setTimeout(no,4000))]).catch(()=>caches.match('index.html').then(h=>h||caches.match('./')||net)));
    return;
  }
  e.respondWith(caches.match(r,{ignoreSearch:true}).then(hit=>{
    if(hit){
      const range=r.headers.get('range');
      if(range&&hit.headers.get('content-type')&&hit.headers.get('content-type').startsWith('audio')){
        return hit.arrayBuffer().then(buf=>{const m=/bytes=(\d+)-(\d*)/.exec(range);const s=+m[1],en=m[2]?+m[2]:buf.byteLength-1;
          return new Response(buf.slice(s,en+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Range':`bytes ${s}-${en}/${buf.byteLength}`,'Content-Length':String(en-s+1),'Accept-Ranges':'bytes'}})});
      }
      return hit;
    }
    return fetch(r).then(res=>{if(res.ok&&(r.url.includes('fonts.g')||new URL(r.url).origin===location.origin)){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp))}return res}).catch(()=>caches.match('index.html'));
  }));
});
// Tapping a reminder notification opens the app (or brings it to the front).
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{for(const c of cs){if('focus' in c)return c.focus()}return self.clients.openWindow('./')}))});
