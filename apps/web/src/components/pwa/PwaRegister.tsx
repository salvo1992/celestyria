'use client';

import { useEffect } from 'react';

/** Registers the service worker in production and on HTTPS previews only. */
export function PwaRegister() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    const isSecure = window.location.protocol === 'https:' || window.location.hostname === 'localhost';
    if (!isSecure) return;
    const timer = window.setTimeout(() => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        /* registration is best effort; the site works without it */
      });
    }, 1500);
    return () => window.clearTimeout(timer);
  }, []);

  return null;
}
