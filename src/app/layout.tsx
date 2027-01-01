import type { Metadata, Viewport } from 'next';
import { Alata, Instrument_Sans, Red_Hat_Mono } from 'next/font/google';
import './globals.css';
import { CustomerProvider } from '@/context/CustomerContext';
import { LanguageProvider } from '@/components/providers/LanguageProvider';
import { CallWaiterModal } from '@/components/service/CallWaiterModal';
import { ThemeApplier } from '@/components/theme/ThemeApplier';
import { CapacitorAppLinkHandler } from '@/components/auth/CapacitorAppLinkHandler';
import { OfflineGuard } from '@/components/OfflineGuard';
import { SplashScreen } from '@/components/SplashScreen';
import { MobileNotificationListener } from '@/components/MobileNotificationListener';
import { NativeMotion } from '@/components/layout/NativeMotion';
import { CeovaInstantNav } from '@/components/layout/CeovaInstantNav';

const alata = Alata({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-alata',
  display: 'swap',
});

const instrumentSans = Instrument_Sans({
  subsets: ['latin'],
  variable: '--font-instrument-sans',
  display: 'swap',
});

const redHatMono = Red_Hat_Mono({
  weight: ['500', '600'],
  subsets: ['latin'],
  variable: '--font-red-hat-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Ceova Restaurant | Contactless QR Dining Experience',
  description: 'Instant contactless restaurant digital menu, table ordering, live order tracking, and digital payments powered by Ceova Restaurant.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Ceova',
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '32x32', type: 'image/x-icon' },
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#0f172a',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${alata.variable} ${instrumentSans.variable} ${redHatMono.variable}`}>
      <body className="min-h-screen bg-light-surface text-light-on-surface font-body antialiased selection:bg-amber-500/20 selection:text-amber-900">
        <CeovaInstantNav accentColor="#0f172a" />
        <SplashScreen />
        <CustomerProvider>
          <LanguageProvider>
            <CapacitorAppLinkHandler />
            <ThemeApplier />
            <NativeMotion>{children}</NativeMotion>
            <MobileNotificationListener />
            <OfflineGuard />
            <CallWaiterModal />
          </LanguageProvider>
        </CustomerProvider>
      </body>
    </html>
  );
}

