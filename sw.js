const CACHE_NAME = "gestao-igreja-v2";

const FILES = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon.svg"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME)
              .then(cache => cache.put("./index.html", copy));
          }
          return response;
        })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;

      return fetch(request).then(response => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME)
            .then(cache => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});

// Recebe a notificação enviada pelo Supabase
self.addEventListener("push", event => {
  let dados = {};

  try {
    dados = event.data ? event.data.json() : {};
  } catch {
    dados = {
      title: "Gestão Igreja",
      body: event.data ? event.data.text() : "Você tem um novo lembrete."
    };
  }

  const titulo = dados.title || "Gestão Igreja";

  const opcoes = {
    body: dados.body || "Você tem um novo lembrete.",
    icon: "./icon.svg",
    badge: "./icon.svg",
    data: {
      url: dados.url || "/gestao-igreja/"
    },
    vibrate: [200, 100, 200],
    tag: "lembrete-gestao-igreja"
  };

  event.waitUntil(
    self.registration.showNotification(titulo, opcoes)
  );
});

// Abre o aplicativo quando a pessoa toca na notificação
self.addEventListener("notificationclick", event => {
  event.notification.close();

  const destino = new URL(
    event.notification.data?.url || "/gestao-igreja/",
    self.location.origin
  );

  if (destino.origin !== self.location.origin) return;

  event.waitUntil(
    clients.matchAll({
      type: "window",
      includeUncontrolled: true
    }).then(janelas => {
      for (const janela of janelas) {
        if ("focus" in janela) {
          return janela.focus();
        }
      }

      return clients.openWindow(destino.href);
    })
  );
});
