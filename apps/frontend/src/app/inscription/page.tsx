import AuthScreen from '@/components/AuthScreen';
import { safeNextPath } from '@/lib/session';

export const metadata = {
  title: 'Créer un compte',
  description: 'Créez votre compte Allz pour gérer vos favoris, votre panier et vos commandes.',
  robots: { index: false, follow: false },
};

export default async function InscriptionPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return <AuthScreen mode="signup" next={safeNextPath(next)} />;
}
