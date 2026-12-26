'use client';

import { useLocale } from '@/components/LocaleProvider';
import { tierBadge, TIER_LABELS } from '@/lib/catalog';

/**
 * Badge de gamme. Les niveaux supérieurs affichent une coche certifiée.
 */
export default function CertifiedBadge({ tier }: { tier?: string | undefined }) {
  const { t } = useLocale();
  const tone = tierBadge(tier);
  if (!tier) return null;
  const label = TIER_LABELS[tier] ?? tier;
  if (!tone) return <span className="certified certified--plain">{label}</span>;

  return (
    <span className={`certified certified--${tone}`}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          className="certified__shape"
          d="M12 1.6l2.5 1.9 3.1-.3 1 3 2.7 1.6-1 3 1 3-2.7 1.6-1 3-3.1-.3L12 22.4l-2.5-1.9-3.1.3-1-3L2.7 16.2l1-3-1-3 2.7-1.6 1-3 3.1.3z"
        />
        <path
          d="M8.3 12.3l2.5 2.4 4.9-5"
          fill="none"
          stroke="#fff"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {label} · {t('product.certified')}
    </span>
  );
}
