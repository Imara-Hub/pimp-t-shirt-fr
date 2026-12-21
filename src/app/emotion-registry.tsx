'use client';

import createCache from '@emotion/cache';
import { CacheProvider } from '@emotion/react';
import { useServerInsertedHTML } from 'next/navigation';
import { useState, type ReactNode } from 'react';

/**
 * Collects the styles Chakra makes while the server draws a page and puts them in <head>, chunk by chunk. Without it,
 * Emotion writes <style> tags inline beside the components, the browser's first render has none there, and React
 * reports a hydration mismatch.
 */
export function EmotionRegistry({ children }: { children: ReactNode }) {
  const [registry] = useState(() => {
    const cache = createCache({ key: 'css' });
    // Global styles go through the cache too, instead of an inline <style> of their own.
    cache.compat = true;
    const insert = cache.insert.bind(cache);
    let names: string[] = [];
    cache.insert = (...args) => {
      const name = args[1].name;
      if (cache.inserted[name] === undefined) names.push(name);
      return insert(...args);
    };
    /** The styles made since the last call, so each is sent once. */
    const flush = () => {
      const flushed = names;
      names = [];
      return flushed;
    };
    return { cache, flush };
  });

  useServerInsertedHTML(() => {
    const names = registry.flush();
    if (names.length === 0) return null;
    const css = names.map((name) => registry.cache.inserted[name]).filter((style) => typeof style === 'string').join('');
    return <style key={registry.cache.key} data-emotion={`${registry.cache.key} ${names.join(' ')}`} dangerouslySetInnerHTML={{ __html: css }} />;
  });

  return <CacheProvider value={registry.cache}>{children}</CacheProvider>;
}
