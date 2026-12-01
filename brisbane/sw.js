const V='brisbane3d-v10';const FILES=['./','./index.html','./manifest.json','./icon-180.png','./icon-192.png','./icon-512.png','./radio/edison1.mp3','./radio/edison2.mp3','./radio/jazz1.mp3','./radio/jazz2.mp3','./radio/jazz3.mp3','./radio/rag1.mp3','./radio/rag2.mp3','./radio/rag3.mp3','./radio/swing1.mp3','./radio/swing2.mp3','./radio/swing3.mp3','./radio/waltz1.mp3','./radio/waltz2.mp3'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(FILES.map(f=>fetch(new Request(f,{cache:'reload'})).then(r=>{if(r.ok&&r.status===200)return c.put(f,r)}).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
async function media(q){const u=new URL(q.url);const key='.'+u.pathname.slice(u.pathname.lastIndexOf('/radio/'));const c=await caches.open(V);let r=await c.match(key);if(!r){r=await fetch(u.href,{cache:'reload'});if(r.ok&&r.status===200)await c.put(key,r.clone());else return r}
 const range=q.headers.get('range');if(!range)return r;const b=await r.blob();const m=/bytes=(\d*)-(\d*)/.exec(range)||[];const s=+m[1]||0;const end=m[2]?Math.min(+m[2],b.size-1):b.size-1;
 return new Response(b.slice(s,end+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Range':`bytes ${s}-${end}/${b.size}`,'Content-Length':String(end-s+1),'Accept-Ranges':'bytes'}})}
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET')return;const u=new URL(q.url);if(u.origin!==location.origin)return;
 if(u.pathname.includes('/radio/')){e.respondWith(media(q));return}
 const isPage=q.mode==='navigate'||u.pathname.endsWith('/')||u.pathname.endsWith('.html');
 if(isPage){e.respondWith(fetch(q,{cache:'no-cache'}).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put('./index.html',cp))}return res}).catch(()=>caches.match('./index.html')));return}
 e.respondWith(caches.match(q,{ignoreSearch:true}).then(r=>r||fetch(q).then(res=>{if(res.status===200){const cp=res.clone();caches.open(V).then(c=>c.put(q,cp))}return res})))});
