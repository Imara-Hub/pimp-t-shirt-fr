'use client';

import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { en, type MessageKey } from './en';
import { sw, swServerMessages } from './sw';

export const LANGUAGES = ['en', 'sw'] as const;
export type Language = (typeof LANGUAGES)[number];

const STORAGE_KEY = 'pmt.lang';
const DICTIONARIES: Record<Language, Record<MessageKey, string>> = { en, sw };
/** For dates and numbers written out by the browser. */
export const LOCALES: Record<Language, string> = { en: 'en-GB', sw: 'sw-TZ' };

export type Values = Record<string, string | number>;
export type Translate = (key: MessageKey, values?: Values) => string;

/** The text for `key` in `language`, with each `{name}` filled from `values`. */
export function translate(language: Language, key: MessageKey, values?: Values): string {
  const text = DICTIONARIES[language][key];
  return values ? text.replace(/\{(\w+)\}/g, (match, name: string) => String(values[name] ?? match)) : text;
}

/** A message from the server in the chosen language, when it is one we know; otherwise as sent. */
export function translateServer(language: Language, message: string): string {
  return language === 'sw' ? (swServerMessages[message] ?? message) : message;
}

const listeners = new Set<() => void>();
let memory: Language = 'en';

function isLanguage(value: unknown): value is Language {
  return LANGUAGES.some((language) => language === value);
}

function read(): Language {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return isLanguage(stored) ? stored : memory;
  } catch {
    return memory;
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

/** Remembers the choice on this device and updates every screen showing text. */
export function setLanguage(language: Language): void {
  memory = language;
  try {
    window.localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // Storage is blocked: the choice lasts until the tab closes.
  }
  for (const listener of listeners) listener();
}

/** The language chosen on this device; English until one is picked (and while the page renders on the server). */
export function useLanguage(): Language {
  const language = useSyncExternalStore(subscribe, read, () => 'en' as const);
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  return language;
}

/** `t('sell.total')` in the chosen language. */
export function useT(): Translate {
  const language = useLanguage();
  return useCallback((key, values) => translate(language, key, values), [language]);
}
