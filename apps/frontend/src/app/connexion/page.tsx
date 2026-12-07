import AuthScreen from '@/features/auth/components/AuthScreen';
import { safeNextPath } from '@/features/auth/lib/session';

export const metadata = {
  title: 'Connexion — Allz',
  description: 'Connectez-vous à votre compte Allz pour retrouver vos favoris et vos commandes.',
};

export default async function ConnexionPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return <AuthScreen mode="login" next={safeNextPath(next)} />;
}
