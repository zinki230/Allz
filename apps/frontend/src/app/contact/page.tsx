import type { Metadata } from 'next';
import ContactForm from '@/components/ContactForm';

export const metadata: Metadata = {
  title: 'Contact Allz',
  description: 'Écrivez au service client Allz : commandes, livraison, retours.',
};

export default function ContactPage() {
  return <ContactForm />;
}
