import type { Metadata } from 'next';
import ResetPasswordForm from '@/components/ResetPasswordForm';

export const metadata: Metadata = {
  title: 'Nouveau mot de passe Allz',
  description: 'Choisissez un nouveau mot de passe pour votre compte Allz.',
  robots: { index: false, follow: false },
};

export default function ReinitialiserMotDePassePage() {
  return <ResetPasswordForm />;
}
