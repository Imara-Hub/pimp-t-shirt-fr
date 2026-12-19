'use client';

import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import { SHOP_TIME_ZONE } from '@/lib/time';
import { en, type MessageKey } from './en';
import { swahiliMessage } from './messages/errors';
import { sw } from './sw';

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

/** A `t` for `language`, for code outside components (and tests). */
export function translatorFor(language: Language): Translate {
  return (key, values) => translate(language, key, values);
}

/** A form-check or server message in the chosen language, when it is one we know; otherwise as it came. */
export function translateMessage(language: Language, message: string): string {
  return language === 'sw' ? (swahiliMessage(message) ?? message) : message;
}

/** `translateMessage` in the chosen language, for showing error text. */
export function useMessage(): (message: string) => string {
  const language = useLanguage();
  return useCallback((message) => translateMessage(language, message), [language]);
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
  return useMemo(() => translatorFor(language), [language]);
}

export interface DateFormat {
  /** Shop time (Tanzania), e.g. "16 Dec 2026, 21:15". */
  time: (iso: string) => string;
  /** Shop date (Tanzania), e.g. "16 Dec 2026". */
  date: (iso: string) => string;
  /** Shop clock time (Tanzania), e.g. "21:15". */
  clock: (iso: string) => string;
  /** Shop date in full (Tanzania), e.g. "Saturday 19 December 2026". */
  fullDate: (iso: string) => string;
}

/** Dates and times in the shop's time zone, written in `language`. */
export function dateFormatFor(language: Language): DateFormat {
  const timeFormat = new Intl.DateTimeFormat(LOCALES[language], { dateStyle: 'medium', timeStyle: 'short', timeZone: SHOP_TIME_ZONE });
  const dateFormat = new Intl.DateTimeFormat(LOCALES[language], { dateStyle: 'medium', timeZone: SHOP_TIME_ZONE });
  const clockFormat = new Intl.DateTimeFormat(LOCALES[language], { timeStyle: 'short', timeZone: SHOP_TIME_ZONE });
  const fullDateFormat = new Intl.DateTimeFormat(LOCALES[language], { dateStyle: 'full', timeZone: SHOP_TIME_ZONE });
  return {
    time: (iso) => timeFormat.format(new Date(iso)),
    date: (iso) => dateFormat.format(new Date(iso)),
    clock: (iso) => clockFormat.format(new Date(iso)),
    fullDate: (iso) => fullDateFormat.format(new Date(iso)),
  };
}

/** `dates.time(sale.createdAt)` in the chosen language. */
export function useDates(): DateFormat {
  const language = useLanguage();
  return useMemo(() => dateFormatFor(language), [language]);
}
