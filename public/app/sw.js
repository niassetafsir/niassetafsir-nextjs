// Manṭiq al-Fayḍa app (/app). Text and data are kept as they are used;
// audio is kept in 'mfa-audio' when a lesson is saved or a part is played,
// and range requests (which the audio player makes) are answered from it.
const V='mfa-v43', AUDIO='mfa-audio';
const SHELL=['/app','/app/fonts.css','/app/manifest.webmanifest','/app/data/index.json','/app/data/verses.json','/app/data/rootmap.json','/app/data/rootgloss.json','/app/data/glossfix.json','/app/data/lane/index.json',
  '/app/f/alkalami-arabic-400-normal.woff2','/app/f/alkalami-extra-400-normal.woff2','/app/f/gentium-book-plus-latin-400-italic.woff2','/app/f/gentium-book-plus-latin-400-normal.woff2','/app/f/gentium-book-plus-latin-700-normal.woff2','/app/f/gentium-book-plus-latin-ext-400-italic.woff2','/app/f/gentium-book-plus-latin-ext-400-normal.woff2','/app/f/gentium-book-plus-latin-ext-700-normal.woff2','/app/f/harmattan-arabic-400-normal.woff2','/app/f/harmattan-arabic-700-normal.woff2','/app/f/harmattan-extra-400-normal.woff2','/app/f/harmattan-extra-700-normal.woff2','/app/data/l1.json','/app/data/l2.json','/app/data/l3.json','/app/data/l4.json','/app/data/l5.json','/app/data/l6.json','/app/data/l7.json','/app/data/l8.json','/app/data/l9.json','/app/data/l10.json','/app/data/l11.json','/app/data/l12.json','/app/data/l13.json','/app/data/l14.json','/app/data/l15.json','/app/data/l16.json','/app/data/l17.json','/app/data/l18.json','/app/data/l19.json','/app/data/l20.json','/app/data/l21.json','/app/data/l22.json','/app/data/l23.json','/app/data/l24.json','/app/data/l25.json','/app/data/l26.json','/app/data/l27.json','/app/data/l28.json','/app/data/l29.json','/app/data/l30.json','/app/data/l31.json','/app/data/l32.json','/app/data/l33.json','/app/data/l34.json','/app/data/l35.json','/app/data/l36.json','/app/data/l37.json','/app/data/l38.json','/app/data/l39.json','/app/data/l40.json','/app/data/l41.json','/app/data/l42.json','/app/data/l43.json','/app/data/l44.json','/app/data/l45.json','/app/data/l46.json','/app/data/l47.json','/app/data/l48.json','/app/data/l49.json','/app/data/l50.json','/app/data/l51.json','/app/data/l52.json','/app/data/l53.json','/app/data/l54.json','/app/data/l55.json','/app/data/l56.json'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('mfa-v')&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
async function audio(req){
  const c=await caches.open(AUDIO), url=new URL(req.url).pathname;
  let hit=await c.match(url);
  if(!hit){
    const range=req.headers.get('range');
    try{const r=await fetch(url);if(r.ok&&r.status===200){c.put(url,r.clone());hit=r}else return fetch(req)}
    catch{return new Response('',{status:504})}
    if(!range)return hit;
  }
  const range=req.headers.get('range');
  if(!range)return hit;
  const buf=await hit.clone().arrayBuffer(), n=buf.byteLength;
  const m=/bytes=(\d*)-(\d*)/.exec(range)||[];let s=m[1]?+m[1]:0,end=m[2]?+m[2]:n-1;if(!m[1]&&m[2]){s=n-+m[2];end=n-1}
  end=Math.min(end,n-1);if(s>end)return new Response('',{status:416,headers:{'Content-Range':`bytes */${n}`}});
  return new Response(buf.slice(s,end+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Length':String(end-s+1),'Content-Range':`bytes ${s}-${end}/${n}`,'Accept-Ranges':'bytes'}});
}
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(u.origin!==location.origin||!u.pathname.startsWith('/app')||e.request.method!=='GET')return;
  if(u.pathname.startsWith('/app/audio/')){e.respondWith(audio(e.request));return}
  const key=e.request.mode==='navigate'?'/app':u.pathname;
  // The page and its text: ask the site first, for up to 2 seconds, so a new version shows on the first tap;
  // offline or slow, the saved copy. Fonts and the rest: saved copy first.
  const fresh=e.request.mode==='navigate'||u.pathname.endsWith('.json')||u.pathname.endsWith('.webmanifest');
  e.respondWith(caches.open(V).then(async c=>{
    const hit=await c.match(key);
    const net=(fresh?fetch(u.href,{cache:'no-cache',credentials:'same-origin'}):fetch(e.request)).then(r=>{if(r.ok)c.put(key,r.clone());return r});
    if(!fresh)return hit||net.catch(()=>hit);
    if(!hit)return net;
    return Promise.race([net.catch(()=>hit),new Promise(r=>setTimeout(()=>r(hit),2000))]);
  }));
});
