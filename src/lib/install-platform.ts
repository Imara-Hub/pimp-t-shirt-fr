/**
 * How this device installs the app when the browser has not offered its own install dialog (Safari never does).
 * - ios: iPhone and iPad, from Safari's Share menu (iPadOS says it is a Mac, but has a touch screen).
 * - mac-safari: Safari on a Mac, File > Add to Dock.
 * - android-firefox / desktop-firefox: Firefox installs on Android only.
 * - browser-menu: Chrome, Edge and the rest, from the browser's own menu.
 */
export type InstallHow = 'ios' | 'mac-safari' | 'android-firefox' | 'desktop-firefox' | 'browser-menu';

export function installHowFor(userAgent: string, maxTouchPoints: number): InstallHow {
  const iPadAsMac = /Macintosh/.test(userAgent) && maxTouchPoints > 1;
  if (/iPhone|iPad|iPod/.test(userAgent) || iPadAsMac) return 'ios';
  if (/Firefox\//.test(userAgent)) return /Android/.test(userAgent) ? 'android-firefox' : 'desktop-firefox';
  if (/Macintosh/.test(userAgent) && /Safari\//.test(userAgent) && !/Chrome|Chromium|Edg\/|OPR\//.test(userAgent)) {
    return 'mac-safari';
  }
  return 'browser-menu';
}
