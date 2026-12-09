'use client';

import { useEffect } from 'react';

export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    // A service worker in front of the dev server serves stale chunks and
    // breaks the app after an edit. Development also clears any worker left
    // behind by an earlier visit.
    if (process.env.NODE_ENV !== 'production') {
      void navigator.serviceWorker.getRegistrations().then((registrations) => {
        for (const registration of registrations) void registration.unregister();
      });
      return;
    }

    void navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      // PWA installation remains optional; a registration failure must not
      // prevent the audit application from loading.
    });
  }, []);

  return null;
}
