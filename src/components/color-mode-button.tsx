'use client';

import { IconButton } from '@chakra-ui/react';
import { Moon, Sun } from 'lucide-react';
import { setColorMode, useColorMode } from '@/lib/color-mode';
import { useT } from '@/lib/i18n/i18n';

/** Sun in dark mode, moon in light: switches the whole app and remembers it on this device. */
export function ColorModeButton() {
  const mode = useColorMode();
  const t = useT();
  const dark = mode === 'dark';
  return (
    <IconButton
      variant="ghost"
      borderRadius="full"
      aria-label={t(dark ? 'shell.lightMode' : 'shell.darkMode')}
      onClick={() => setColorMode(dark ? 'light' : 'dark')}
    >
      {dark ? <Sun /> : <Moon />}
    </IconButton>
  );
}
