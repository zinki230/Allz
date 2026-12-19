import type { Metadata } from 'next';
import AccountView from '@/components/AccountView';

export const metadata: Metadata = {
  title: 'Mon compte Allz',
  description: "Votre profil Allz : votre panier, la boutique et l'aide.",
};

export default function ComptePage() {
  return <AccountView />;
}
