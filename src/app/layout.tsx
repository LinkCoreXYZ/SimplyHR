import '@fontsource-variable/dm-sans';
import '@fontsource-variable/outfit';
import './globals.css';
import './globals-extra.css';
import './theme.css';

import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { PwaRegister } from '@/components/PwaRegister';

export const metadata: Metadata = {
  title: {
    default: 'SimplyHR',
    template: '%s · SimplyHR',
  },
  description:
    'SimplyHR keeps your team, attendance, leave, payroll, hiring, and HR records in one simple place.',
  applicationName: 'SimplyHR',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'SimplyHR',
    statusBarStyle: 'default',
  },
  icons: {
    icon: [
      { url: '/favicon.png', sizes: '32x32', type: 'image/png' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#14233f',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var p=localStorage.getItem('simplyhr-theme')||'auto';var d=p==='auto'?(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):p;document.documentElement.dataset.theme=d;document.documentElement.dataset.themePreference=p;}catch(e){}})();",
          }}
        />
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
