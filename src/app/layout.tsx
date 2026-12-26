import type { Metadata, Viewport } from 'next';
import { cookies } from 'next/headers';
import type { ReactNode } from 'react';
import { COLOR_MODE_KEY } from '@/lib/color-mode-key';
import { THEME_COLOR } from '@/lib/theme-color';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: 'Pimp My T-shirt POS',
  description: 'Point of sale for Pimp My T-shirt',
  // Plain files in public/, not app/icon.png: that would be a route handler, whose generated types fail our strict checks.
  icons: { icon: '/icon.png', apple: '/apple-icon.png' },
  // The manifest is linked in <head> below, with credentials: it sits behind the access link (src/proxy.ts).
  // Never listed by search engines; the proxy also sends X-Robots-Tag on every page.
  robots: { index: false, follow: false },
  applicationName: 'Pimp POS',
  // Added to an iPhone or iPad Home Screen: its own full-screen app, named under the icon.
  appleWebApp: { capable: true, title: 'Pimp POS', statusBarStyle: 'default' },
  // Prices, phone numbers and receipt numbers stay plain text, not links Safari makes up.
  formatDetection: { telephone: false, email: false, address: false, date: false },
};

async function isDark(): Promise<boolean> {
  return (await cookies()).get(COLOR_MODE_KEY)?.value === 'dark';
}

export async function generateViewport(): Promise<Viewport> {
  return {
    width: 'device-width',
    initialScale: 1,
    // Drawn to the screen's edges; the shell keeps its bars clear of notches and the home bar (safe-area insets).
    viewportFit: 'cover',
    themeColor: (await isDark()) ? THEME_COLOR.dark : THEME_COLOR.light,
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  // The mode saved on this device comes with the request, so the page is drawn dark from the start: no white flash,
  // and no script in the page to set it.
  const dark = await isDark();
  return (
    // The switch changes the class on <html> in the browser; React is told it may differ from what was sent.
    <html lang="en" className={dark ? 'dark' : undefined} style={{ colorScheme: dark ? 'dark' : 'light' }} suppressHydrationWarning>
      <head>
        {/* Lets Chrome and Edge offer to install the app. With credentials, so the browser sends the access cookie. */}
        <link rel="manifest" href="/manifest.webmanifest" crossOrigin="use-credentials" />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
