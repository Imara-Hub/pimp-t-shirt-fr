'use client';

import { useSyncExternalStore } from 'react';
import { COLOR_MODE_KEY } from './color-mode-key';

export type ColorMode = 'light' | 'dark';


const listeners = new Set<() => void>();

function current(): ColorMode {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Light (the default) or dark, kept on this device. Chakra styles everything under a `dark` class on the page. */
export function setColorMode(mode: ColorMode): void {
  const root = document.documentElement;
  root.classList.toggle('dark', mode === 'dark');
  root.style.colorScheme = mode;
  try {
    localStorage.setItem(COLOR_MODE_KEY, mode);
  } catch {
    // Private browsing may refuse storage; the mode still applies until the page is closed.
  }
  listeners.forEach((listener) => listener());
}

export function useColorMode(): ColorMode {
  return useSyncExternalStore(subscribe, current, () => 'light');
}
