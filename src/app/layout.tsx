import type { Metadata, Viewport } from 'next';
import { cookies } from 'next/headers';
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

export default async function RootLayout({ children }: { children: ReactNode }) {
  // The mode saved on this device comes with the request, so the page is drawn dark from the start: no white flash,
  // and no script in the page to set it.
  const dark = (await cookies()).get(COLOR_MODE_KEY)?.value === 'dark';
  return (
    // The switch changes the class on <html> in the browser; React is told it may differ from what was sent.
    <html lang="en" className={dark ? 'dark' : undefined} style={{ colorScheme: dark ? 'dark' : 'light' }} suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
