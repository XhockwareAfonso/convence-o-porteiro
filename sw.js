const C = 'porteiro-v10';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-180.png', './privacidade.html'];
// Porteiros do dia, pela mesma ordem do jogo (o #1 foi a 10 de dezembro de 2026).
const DIA = ['a Fernanda, a fiscal do estacionamento', 'a Avó Lurdes', 'o Chef Duarte', 'a Rainha Amélia III', 'o Capitão Zé Barbas', 'a Comandante Inês, a astronauta', 'o Sr. Armando, o revisor', 'a Dona Célia, a guarda do museu', 'a Professora Helena', 'o Mister Carlos, o treinador', 'o Vasco, o rececionista do hotel', 'o Tomás, o aprendiz de mago', 'a Júri Margarida', 'o pai, às onze da noite'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C && k !== 'porteiro-estado').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then(hit => {
      const net = fetch(e.request).then(r => {
        if (r && (r.ok || r.type === 'opaque')) { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); }
        return r;
      }).catch(() => hit);
      return hit || net;
    })
  );
});

// Lembrete diário: o Chrome acorda a app uma vez por dia (com a app instalada) e avisamos se ainda não jogaste.
const hoje = () => { const n = new Date(); return n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0'); };
async function lembrar() {
  let st = {};
  try { const r = await (await caches.open('porteiro-estado')).match('/__estado'); if (r) st = await r.json(); } catch (e) {}
  if (!st.on) return;
  const t = hoje(), h = new Date().getHours();
  if (st.lastDay === t || st.dg === t) return;          // já jogou hoje
  if (h < 10 || h >= 22) return;                          // nada de avisos de madrugada
  const n = new Date(), dn = Math.round((Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) - Date.UTC(2026, 11, 10)) / 864e5) + 1;
  const quem = DIA[((dn - 1) % DIA.length + DIA.length) % DIA.length];
  const corpo = st.streak > 0 ? `Hoje à porta está ${quem}. Não percas a sequência de ${st.streak} ${st.streak === 1 ? 'dia' : 'dias'}!` : `Hoje à porta está ${quem}. Consegues convencê-l${quem.startsWith('a ') ? 'a' : 'o'}?`;
  await self.registration.showNotification('Porteiro do dia #' + dn, { body: corpo, icon: 'icon-192.png', badge: 'icon-192.png', tag: 'porteiro-dia', renotify: false });
}
self.addEventListener('periodicsync', e => { if (e.tag === 'lembrete') e.waitUntil(lembrar()); });
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) { if ('focus' in c) return c.focus(); }
    return self.clients.openWindow('./');
  }));
});
