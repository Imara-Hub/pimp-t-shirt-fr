import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { COLOR_MODE_KEY } from '@/lib/color-mode-key';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: 'Pimp My T-shirt POS',
  description: 'Point of sale for Pimp My T-shirt',
  // Plain files in public/, not app/icon.png: that would be a route handler, whose generated types fail our strict checks.
  icons: { icon: '/icon.png', apple: '/apple-icon.png' },
  // Lets Chrome and Edge offer to install the app ("Install app" in the account menu).
  manifest: '/manifest.webmanifest',
};

export const viewport: Viewport = { themeColor: '#2563eb' };

/** Applies the mode saved on this device; light when nothing is saved (or storage is refused). */
const COLOR_MODE_SCRIPT = `try{if(localStorage.getItem('${COLOR_MODE_KEY}')==='dark'){document.documentElement.classList.add('dark');document.documentElement.style.colorScheme='dark'}}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The script sets the `dark` class before first paint, so a dark-mode device never flashes white; React is told
    // the class on <html> is expected to differ from the server's.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: COLOR_MODE_SCRIPT }} />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
