// 앱 파일을 저장해 두어 인터넷이 없어도 앱이 열리게 함
// 저장 이름을 forestmap-data- 로 시작해야 같은 주소의 도면 앱이 지우지 않음
const V = 'forestmap-data-photozip-v3';
const S = 'forestmap-data-photozip-share'; // 갤러리에서 공유로 받은 사진을 잠시 두는 곳
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('forestmap-data-photozip-') && k !== V && k !== S).map(k => caches.delete(k))))); self.clients.claim();
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return;
  // 갤러리 앱에서 「공유 → 사진줄이기」로 보낸 사진 받기
  if (e.request.method === 'POST' && u.pathname.endsWith('/share')) {
    e.respondWith((async () => {
      try {
        const fd = await e.request.formData();
        const fs = fd.getAll('photos').filter(f => f && typeof f !== 'string' && f.size);
        const c = await caches.open(S), t = Date.now();
        for (let i = 0; i < fs.length; i++) {
          const f = fs[i];
          await c.put(new Request(new URL('shared/' + t + '-' + String(i).padStart(4, '0'), self.registration.scope).href),
            new Response(f, { headers: { 'content-type': f.type || 'image/jpeg', 'x-name': encodeURIComponent(f.name || '사진.jpg') } }));
        }
      } catch (err) {}
      return Response.redirect(new URL('./?shared=1', self.registration.scope).href, 303);
    })());
    return;
  }
  if (e.request.method !== 'GET') return;
  // 화면(페이지)은 항상 새것을 받아 옴 (예전 화면이 남지 않게)
  const req = e.request.mode === 'navigate' ? fetch(e.request.url, { cache: 'no-cache' }) : fetch(e.request);
  e.respondWith(req.then(r => { const c = r.clone(); caches.open(V).then(ca => ca.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
