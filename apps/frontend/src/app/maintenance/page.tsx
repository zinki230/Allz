import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Maintenance from '@/components/Maintenance';

export const metadata = {
  title: 'En maintenance — Allz',
  description: 'Cette page sera disponible très prochainement.',
};

export default function MaintenancePage() {
  return (
    <div className="maintenance">
      <Header variant="shop" />
      <Maintenance />
      <Footer />
    </div>
  );
}
