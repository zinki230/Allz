import VerificationForm from '@/components/VerificationForm';
import { safeNextPath } from '@/lib/session';

export const metadata = {
  title: 'Vérification Allz',
  description: 'Saisissez le code de vérification envoyé par e-mail.',
  robots: { index: false, follow: false },
};

export default async function VerificationPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; next?: string }>;
}) {
  const { email, next } = await searchParams;
  return <VerificationForm email={email ?? ''} next={safeNextPath(next)} />;
}
