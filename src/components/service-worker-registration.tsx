'use client';

import { useEffect } from 'react';

export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    void navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      // PWA installation remains optional; a registration failure must not
      // prevent the audit application from loading.
    });
  }, []);

  return null;
}
