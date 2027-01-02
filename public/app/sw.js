// Manṭiq al-Fayḍa app (/app). Only the page itself is fetched on install. Lessons and reference
// data are kept in 'mfa-data' as they are opened, and kept across updates: an update re-asks
// the site for each file, which answers 'unchanged' (304) for every file that has not changed.
// Fonts are kept in 'mfa-static' once and never fetched again.
// audio is kept in 'mfa-audio' when a lesson is saved or a part is played,
// and range requests (which the audio player makes) are answered from it.
const V='mfa-v48', AUDIO='mfa-audio', DATA='mfa-data', STATIC='mfa-static';
const SHELL=['/app', '/app/fonts.css', '/app/manifest.webmanifest', '/app/data/index.json', '/app/data/rootmap.json', '/app/data/rootgloss.json', '/app/data/lane/index.json'];
const FONTS=['/app/f/alkalami-arabic-400-normal.woff2', '/app/f/alkalami-extra-400-normal.woff2', '/app/f/gentium-book-plus-latin-400-italic.woff2', '/app/f/gentium-book-plus-latin-400-normal.woff2', '/app/f/gentium-book-plus-latin-700-normal.woff2', '/app/f/gentium-book-plus-latin-ext-400-italic.woff2', '/app/f/gentium-book-plus-latin-ext-400-normal.woff2', '/app/f/gentium-book-plus-latin-ext-700-normal.woff2', '/app/f/harmattan-arabic-400-normal.woff2', '/app/f/harmattan-arabic-700-normal.woff2', '/app/f/harmattan-extra-400-normal.woff2', '/app/f/harmattan-extra-700-normal.woff2'];
const plain=async r=>r&&r.redirected?new Response(await r.blob(),{status:r.status,statusText:r.statusText,headers:r.headers}):r;
self.addEventListener('install',e=>{e.waitUntil(Promise.all([
  caches.open(V).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'no-cache'})))),
  caches.open(STATIC).then(async c=>{for(const u of FONTS)if(!await c.match(u))await c.add(u).catch(()=>{})})
]).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(async ks=>{
  const old=ks.filter(k=>k.startsWith('mfa-v')&&k!==V),d=await caches.open(DATA),f=await caches.open(STATIC);
  // carry lessons and fonts kept by earlier versions across, so nothing already saved is lost
  for(const k of old){const c=await caches.open(k);for(const r of await c.keys()){const p=new URL(r.url).pathname;
    if(/^\/app\/data\/.+\.json$/.test(p)&&!SHELL.includes(p)&&!await d.match(p))await d.put(p,await c.match(r));
    else if(p.startsWith('/app/f/')&&!await f.match(p))await f.put(p,await c.match(r))}}
  await Promise.all(old.map(k=>caches.delete(k)))}).then(()=>self.clients.claim()))});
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
  // offline or slow, the saved copy. Fonts: saved copy first. Lesson files live in DATA so updates keep them.
  const isData=/^\/app\/data\/.+\.json$/.test(u.pathname)&&!SHELL.includes(u.pathname);
  const isFont=u.pathname.startsWith('/app/f/');
  const fresh=e.request.mode==='navigate'||u.pathname.endsWith('.json')||u.pathname.endsWith('.webmanifest');
  e.respondWith(caches.open(isData?DATA:isFont?STATIC:V).then(async c=>{
    const hit0=await c.match(key),hit=hit0&&await plain(hit0);
    // A page load may not be answered with a redirected response (the site sends /app/ on to /app),
    // so the page is always fetched at /app and any redirected copy is rebuilt as a plain one.
    const net=(e.request.mode==='navigate'?fetch('/app',{cache:'no-cache',credentials:'same-origin'}):fresh?fetch(u.href,{cache:'no-cache',credentials:'same-origin'}):fetch(e.request)).then(plain).then(r=>{if(r.ok)c.put(key,r.clone());return r});
    if(!fresh)return hit||net.catch(()=>hit);
    if(!hit)return net;
    return Promise.race([net.catch(()=>hit),new Promise(r=>setTimeout(()=>r(hit),2000))]);
  }));
});
