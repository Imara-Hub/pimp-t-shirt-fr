'use client';

import { useSyncExternalStore } from 'react';
import { COLOR_MODE_KEY } from './color-mode-key';
import { THEME_COLOR } from './theme-color';

export type ColorMode = 'light' | 'dark';

/** A year: the choice outlasts closing the browser. */
const KEEP_SECONDS = 60 * 60 * 24 * 365;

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
  document.cookie = `${COLOR_MODE_KEY}=${mode}; path=/; max-age=${KEEP_SECONDS}; samesite=lax`;
  // The status bar and an installed app's title bar follow at once.
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[mode]);
  listeners.forEach((listener) => listener());
}

export function useColorMode(): ColorMode {
  return useSyncExternalStore(subscribe, current, () => 'light');
}
