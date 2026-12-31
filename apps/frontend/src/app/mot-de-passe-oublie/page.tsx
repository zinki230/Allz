import type { Metadata } from 'next';
import ForgotPasswordForm from '@/components/ForgotPasswordForm';

export const metadata: Metadata = {
  title: 'Mot de passe oublié Allz',
  description: 'Recevez un lien pour réinitialiser le mot de passe de votre compte Allz.',
  robots: { index: false, follow: false },
};

export default function MotDePasseOubliePage() {
  return <ForgotPasswordForm />;
}
