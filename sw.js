// Dupla Fit · service worker: recebe as notificações e abre o app ao tocar nelas.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { corpo: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.titulo || "Dupla Fit", {
    body: d.corpo || "",
    tag: d.tag || "dupla-fit",
    icon: "icons/icone-192.png",
    badge: "icons/icone-192.png",
    data: { url: "./" },
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const abertos = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of abertos) { if ("focus" in c) return c.focus(); }
    return self.clients.openWindow(new URL("./", self.registration.scope).href);
  })());
});
