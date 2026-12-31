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
  title: {
    default: 'Allz | Boutique de chaussures au Cameroun',
    template: '%s | Allz',
  },
  description:
    'Découvrez les chaussures Allz pour femmes, hommes et enfants. Consultez les modèles, choisissez votre pointure et commandez avec notre équipe à Douala et Yaoundé.',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'fr_CM',
    url: '/',
    siteName: 'Allz',
    title: 'Allz | Boutique de chaussures au Cameroun',
    description:
      'Chaussures pour femmes, hommes et enfants. Découvrez les modèles Allz et commandez à Douala et Yaoundé.',
    images: [
      {
        url: '/images/og-allz.png',
        width: 1200,
        height: 630,
        alt: 'Allz, chaussures pour toute la famille au Cameroun',
      },
    ],
  },
  twitter: {
    card: 'summary',
    title: 'Allz | Boutique de chaussures au Cameroun',
    description: 'Chaussures pour femmes, hommes et enfants. Commande avec Allz au Cameroun.',
    images: ['/images/og-allz.png'],
  },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true } },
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
  const organizationJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': 'https://allz-store.com/#organization',
    name: 'Allz',
    url: 'https://allz-store.com/',
    logo: 'https://allz-store.com/images/logo.png',
    description:
      'Boutique en ligne de chaussures pour femmes, hommes et enfants au Cameroun, avec livraison à Douala et Yaoundé.',
    areaServed: { '@type': 'Country', name: 'Cameroon' },
  };
  const webSiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': 'https://allz-store.com/#website',
    name: 'Allz',
    url: 'https://allz-store.com/',
    inLanguage: 'fr-CM',
    publisher: { '@id': 'https://allz-store.com/#organization' },
  };
  const safeJsonLd = (value: object) =>
    JSON.stringify(value)
      .replace(/</g, '\\u003c')
      .replace(/>/g, '\\u003e')
      .replace(/&/g, '\\u0026');
  return (
    <html lang="fr" className={`${barlow.variable} ${inter.variable} ${montserrat.variable}`}>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(organizationJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(webSiteJsonLd) }}
        />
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
