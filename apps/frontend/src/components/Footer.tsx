'use client';

import Link from 'next/link';
import FormToMaintenance from '@/components/FormToMaintenance';
import { useLocale } from '@/components/LocaleProvider';

export default function Footer() {
  const { t } = useLocale();

  return (
    <footer className="footer">
      <img
        className="footer__bg"
        src="/images/footer-bg.png"
        alt=""
        width={1440}
        height={661}
        loading="lazy"
      />
      <div className="wrap footer__inner">
        <div className="footer__grid">
          <p className="footer__brand">Allz</p>

          <div>
            <h2 className="footer__col-title">{t('footer.shopTitle')}</h2>
            <ul className="footer__list">
              <li>
                <Link href="/boutique">{t('footer.allProducts')}</Link>
              </li>
              <li>
                <Link href="/homme">{t('footer.men')}</Link>
              </li>
              <li>
                <Link href="/femme">{t('footer.women')}</Link>
              </li>
              <li>
                <Link href="/enfants">{t('footer.kids')}</Link>
              </li>
              <li>
                <Link href="/boutique">{t('footer.clothing')}</Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="footer__col-title">{t('footer.serviceTitle')}</h2>
            <ul className="footer__list">
              <li>
                <Link href="/contact">{t('footer.contact')}</Link>
              </li>
              <li>
                <Link href="/livraison">{t('footer.shipping')}</Link>
              </li>
              <li>
                <Link href="/faq">{t('footer.faq')}</Link>
              </li>
              <li>
                <Link href="/guide">{t('footer.guide')}</Link>
              </li>
              <li>
                <Link href="/a-propos">{t('footer.about')}</Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="footer__news-title">
              {/* « e-mail » est insécable : il ne doit jamais se couper après le tiret. */}
              {t('footer.newsletterTitle')
                .split(/(e-mail)/i)
                .map((part, i) =>
                  /^e-mail$/i.test(part) ? (
                    <span className="footer__nowrap" key={i}>
                      {part}
                    </span>
                  ) : (
                    part
                  ),
                )}
            </h2>
            <FormToMaintenance className="newsletter">
              <label className="visually-hidden" htmlFor="newsletter-email">
                {t('footer.emailLabel')}
              </label>
              <input
                id="newsletter-email"
                name="email"
                type="email"
                placeholder={t('footer.emailPlaceholder')}
                required
              />
              <button type="submit" aria-label={t('footer.newsletterAria')}>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M4 12h15M12 5l7 7-7 7" />
                </svg>
              </button>
            </FormToMaintenance>
          </div>
        </div>

        <div className="footer__bottom">
          <span>{t('footer.rights')}</span>
          <span className="footer__legal">
            <Link href="/conditions">{t('footer.terms')}</Link>
            <Link href="/confidentialite">{t('footer.privacy')}</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
