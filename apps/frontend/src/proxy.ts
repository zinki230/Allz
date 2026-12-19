import { NextResponse, type NextRequest } from 'next/server';
import { ADMIN_EMAIL, SESSION_COOKIE } from '@/lib/session';

/**
 * La boutique est publique : n'importe qui peut consulter les articles.
 * Les routes qui supposent un compte (panier, commande/paiement, favoris, compte)
 * exigent une session : sans cookie, redirection vers `/connexion?next=…` puis retour.
 * Si la session est déjà enregistrée dans le navigateur, l'accès passe directement.
 */
const PROTECTED = [
  '/panier',
  '/commande',
  '/favoris',
  '/compte',
  '/admin',
  '/livreur',
  '/dropshipper',
  '/comptable',
];

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isProtected = PROTECTED.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );

  if (!isProtected) return NextResponse.next();

  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');
  const session = request.cookies.get(SESSION_COOKIE)?.value;
  if (isAdminRoute) {
    // Démo : seul le compte administrateur ouvre le backoffice.
    if (session === ADMIN_EMAIL) return NextResponse.next();
  } else if (session) {
    return NextResponse.next();
  }

  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = '/connexion';
  loginUrl.search = '';
  loginUrl.searchParams.set('next', `${pathname}${search}`);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: [
    '/panier/:path*',
    '/commande/:path*',
    '/favoris/:path*',
    '/compte/:path*',
    '/admin/:path*',
    '/livreur/:path*',
    '/dropshipper/:path*',
    '/comptable/:path*',
  ],
};
