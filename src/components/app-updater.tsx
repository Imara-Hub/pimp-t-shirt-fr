'use client';

import { useEffect, useRef } from 'react';
import { useT } from '@/lib/i18n/i18n';
import { toaster } from './toaster';

/** Changes with every build (set in next.config), so a new build installs a new service worker. */
const BUILD = process.env.NEXT_PUBLIC_BUILD_ID ?? 'dev';

/**
 * Registers the service worker in production builds (the offline page, quicker loading) and, when a new build has
 * been deployed while the app is open, offers "Update" instead of switching under the cashier's hands.
 */
export function AppUpdater() {
  // Read when the offer is made, so a language switch does not register the worker again.
  const translate = useT();
  const t = useRef(translate);
  useEffect(() => {
    t.current = translate;
  }, [translate]);
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    let reloading = false;
    const offer = (worker: ServiceWorker) => {
      // The first install has nothing to replace; only a newer build waiting behind a running one is offered.
      if (!navigator.serviceWorker.controller) return;
      toaster.create({
        id: 'app-update',
        type: 'info',
        title: t.current('shell.updateReady'),
        duration: Number.POSITIVE_INFINITY,
        action: { label: t.current('shell.update'), onClick: () => worker.postMessage('SKIP_WAITING') },
      });
    };
    const onControllerChange = () => {
      if (reloading) return;
      reloading = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
    navigator.serviceWorker
      .register(`/sw.js?v=${encodeURIComponent(BUILD)}`)
      .then((registration) => {
        if (registration.waiting) offer(registration.waiting);
        registration.addEventListener('updatefound', () => {
          const installing = registration.installing;
          installing?.addEventListener('statechange', () => {
            if (installing.state === 'installed') offer(installing);
          });
        });
      })
      .catch(() => {
        // Without a worker the app still runs; it only loses the offline page.
      });
    return () => navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
  }, []);
  return null;
}
