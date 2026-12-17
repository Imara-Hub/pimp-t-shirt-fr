import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: 'Pimp My T-shirt POS',
  description: 'Point of sale for Pimp My T-shirt',
  // Plain files in public/, not app/icon.png: that would be a route handler, whose generated types fail our strict checks.
  icons: { icon: '/icon.png', apple: '/apple-icon.png' },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
