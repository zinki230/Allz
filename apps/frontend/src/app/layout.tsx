import type { Metadata, Viewport } from 'next';
import { Barlow, Inter, Montserrat } from 'next/font/google';
import AuthProvider from '@/components/AuthProvider';
import GoogleIdentityProvider from '@/components/GoogleIdentityProvider';
import LocaleProvider from '@/components/LocaleProvider';
import OnboardingGate from '@/components/OnboardingGate';
import ClientEffects from '@/components/ClientEffects';
import MobileTabBar from '@/components/MobileTabBar';
import PwaRegister from '@/components/PwaRegister';
import './globals.css';
import './product-gallery.css';

const barlow = Barlow({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  style: ['normal', 'italic'],
  variable: '--font-display',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-body',
  display: 'swap',
});

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-brand',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://allz-store.com'),
  title: 'Allz Boutique de chaussures',
  description: 'Chaussures pour femmes, hommes et enfants. Collections, nouveautés et promotions.',
  applicationName: 'Allz',
  appleWebApp: { capable: true, statusBarStyle: 'default', title: 'Allz' },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  // Sombre assorti au haut du bandeau de l'accueil mobile.
  themeColor: '#111111',
  width: 'device-width',
  initialScale: 1,
  minimumScale: 0.25,
  maximumScale: 5,
  userScalable: true,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${barlow.variable} ${inter.variable} ${montserrat.variable}`}>
      <body>
        <LocaleProvider>
          <GoogleIdentityProvider>
            <AuthProvider>
              {children}
              <ClientEffects />
              <MobileTabBar />
              <OnboardingGate />
              <PwaRegister />
            </AuthProvider>
          </GoogleIdentityProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
