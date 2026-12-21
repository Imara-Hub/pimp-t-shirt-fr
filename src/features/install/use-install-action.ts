'use client';

import { useState } from 'react';
import { installHowFor, type InstallHow } from '@/lib/install-platform';
import { useInstallApp, useInstalled } from '@/lib/use-install-prompt';

/**
 * What "Install app" does on this device: the browser's own install dialog where it offers one (Chrome and Edge),
 * otherwise the steps for this device (`guide`). No action once the app runs installed.
 */
export function useInstallAction(): { install: (() => void) | undefined; guide: InstallHow | null; closeGuide: () => void } {
  const nativeInstall = useInstallApp();
  const installed = useInstalled();
  const [guide, setGuide] = useState<InstallHow | null>(null);
  const install = installed
    ? undefined
    : () => (nativeInstall ? void nativeInstall() : setGuide(installHowFor(navigator.userAgent, navigator.maxTouchPoints)));
  return { install, guide, closeGuide: () => setGuide(null) };
}
