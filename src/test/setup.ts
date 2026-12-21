import { cleanup, configure } from '@testing-library/react';
import { afterEach } from 'vitest';

// How long findBy… and waitFor wait for the screen to update (default 1s).
configure({ asyncUtilTimeout: 5_000 });

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

// jsdom lays nothing out, so it has no scrolling; the dropdown list scrolls its chosen item into view.
Element.prototype.scrollTo ??= () => {};
Element.prototype.scrollIntoView ??= () => {};
// …nor sizes to watch: the dropdown list follows its box's size.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
