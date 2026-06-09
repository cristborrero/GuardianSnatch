/**
 * GuardianSnatch — Service Worker
 *
 * Handles:
 * - Web Push notifications
 * - Offline fallback (future)
 * - Cache management (future)
 */

const CACHE_NAME = "guardiansnatch-v1";

// Data URI shield icon for notifications (no external files needed)
const ICON_DATA =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 192 192'%3E%3Crect width='192' height='192' rx='32' fill='%234f46e5'/%3E%3Cpath d='M96 40l48 16v32c0 28-16 52-48 64-32-12-48-36-48-64V56l48-16z' fill='white' opacity='0.9'/%3E%3Cpath d='M88 112l-16-16 6-6 10 10 20-20 6 6-26 26z' fill='%234f46e5'/%3E%3C/svg%3E";

// Install event
self.addEventListener("install", (event) => {
  self.skipWaiting();
});

// Activate event
self.addEventListener("activate", (event) => {
  event.waitUntil(clients.claim());
});

// Push event — show notification when push arrives
self.addEventListener("push", (event) => {
  if (!event.data) return;

  try {
    const data = event.data.json();

    const options = {
      body: data.message ?? "New alert from GuardianSnatch",
      icon: ICON_DATA,
      badge: ICON_DATA,
      vibrate: [200, 100, 200],
      data: {
        url: data.url ?? "/dashboard/alerts",
        alertId: data.alertId ?? null,
      },
      actions: [
        {
          action: "open",
          title: "View Alerts",
        },
        {
          action: "dismiss",
          title: "Dismiss",
        },
      ],
      tag: data.tag ?? "guardiansnatch-alert",
      renotify: true,
      requireInteraction:
        data.severity === "high" || data.severity === "critical",
    };

    event.waitUntil(
      self.registration.showNotification(
        data.title ?? "GuardianSnatch",
        options,
      ),
    );
  } catch {
    // Fallback for plain text push
    event.waitUntil(
      self.registration.showNotification(event.data.text(), {
        icon: ICON_DATA,
      }),
    );
  }
});

// Notification click event
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const url = event.notification.data?.url ?? "/dashboard/alerts";

  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if (
            client.url.startsWith(self.location.origin) &&
            "focus" in client
          ) {
            client.postMessage({ type: "NAVIGATE", url });
            return client.focus();
          }
        }
        if (clients.openWindow) {
          return clients.openWindow(url);
        }
      }),
  );
});
