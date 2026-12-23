// Permite abrir la app sin conexión. Debe estar en la misma carpeta que index.html.
// No guarda ni toca los datos de la base: solo la pantalla de la app y sus librerías.
const CACHE = "inventario-6.70.26";
const LIBS = ["libs/chart.js", "libs/chart-datalabels.js", "libs/qrcode.js", "libs/html5-qrcode.js", "libs/html2pdf.js", "manifest.webmanifest", "icono-192.png", "icono-512.png"];
self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.add(new Request("./", { cache: "reload" }));
    await Promise.all(LIBS.map(l => c.add(l).catch(() => {})));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith("inventario-") && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;
  if (r.mode === "navigate") {
    // Con señal siempre abre la última versión; si no responde en 5 s o no hay señal, abre la guardada
    e.respondWith((async () => {
      const c = await caches.open(CACHE), guardada = await c.match("./");
      const red = fetch(r, { cache: "no-cache" }).then(x => { if (x.ok) c.put("./", x.clone()); return x; });
      if (!guardada) return red;
      const fallo = red.then(x => (x.ok ? x : guardada), () => guardada);
      return Promise.race([fallo, new Promise(s => setTimeout(() => s(guardada.clone()), 5000))]);
    })());
    return;
  }
  if (!LIBS.some(l => u.pathname.endsWith("/" + l))) return;                // solo la app y sus librerías, nunca los datos
  e.respondWith((async () => {
    const c = await caches.open(CACHE), g = await c.match(r, { ignoreSearch: true });
    if (g) return g;
    const x = await fetch(r);
    if (x.ok) c.put(r, x.clone());
    return x;
  })());
});
