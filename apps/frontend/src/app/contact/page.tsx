import type { Metadata } from 'next';
import ContactForm from '@/components/ContactForm';

export const metadata: Metadata = {
  title: 'Contacter Allz',
  description:
    'Contactez l’équipe Allz pour une question sur un produit, une commande WhatsApp ou une livraison.',
  alternates: { canonical: '/contact' },
};

export default function ContactPage() {
  return <ContactForm />;
}
