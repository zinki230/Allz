import AuthScreen from '@/components/AuthScreen';
import { safeNextPath } from '@/lib/session';

export const metadata = {
  title: 'Connexion',
  description: 'Connectez-vous à votre compte Allz pour retrouver vos favoris et vos commandes.',
  robots: { index: false, follow: false },
};

export default async function ConnexionPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return <AuthScreen mode="login" next={safeNextPath(next)} />;
}
