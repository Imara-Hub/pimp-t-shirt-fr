'use client';

import { useSyncExternalStore } from 'react';

/** The browser's offer to install the app (Chrome and Edge; Safari has none). */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let offer: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((listener) => listener());

// Caught as soon as this file loads: the browser makes its offer once, often before the menu is on screen.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    offer = event as InstallPromptEvent;
    changed();
  });
  window.addEventListener('appinstalled', () => {
    offer = null;
    changed();
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Opens the browser's install dialog; null when the browser has not offered one (Safari never does). */
export function useInstallApp(): (() => Promise<void>) | null {
  const current = useSyncExternalStore(subscribe, () => offer, () => null);
  if (!current) return null;
  return async () => {
    await current.prompt();
    await current.userChoice;
    // An offer is used once; the browser makes a new one if it still can.
    offer = null;
    changed();
  };
}

/** Running as an installed app (its own window), not in a browser tab. */
const INSTALLED_QUERY = '(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui), (display-mode: window-controls-overlay)';

function subscribeDisplayMode(listener: () => void) {
  const query = window.matchMedia(INSTALLED_QUERY);
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
}

function isInstalled(): boolean {
  // iPhone and iPad Home Screen apps also say so here.
  const iosHomeScreen = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return iosHomeScreen || window.matchMedia(INSTALLED_QUERY).matches;
}

export function useInstalled(): boolean {
  return useSyncExternalStore(subscribeDisplayMode, isInstalled, () => false);
}
