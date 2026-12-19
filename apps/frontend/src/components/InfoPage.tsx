'use client';

import Footer from '@/components/Footer';
import Header from '@/components/Header';
import { useLocale } from '@/components/LocaleProvider';
import type { InfoSlug } from '@/lib/content';
import { useSiteContent } from '@/lib/site-content';

export default function InfoPage({ slug }: { slug: InfoSlug }) {
  const { locale, t } = useLocale();
  const { pages } = useSiteContent();
  const content = pages[slug];

  return (
    <div className="info-page">
      <Header variant="shop" />
      <main className="wrap info">
        <h1 className="info__title">{content.title[locale]}</h1>
        <p className="info__intro">{content.intro[locale]}</p>

        {content.faq ? (
          <div className="info__faq">
            {content.faq.map((item, i) => (
              <details className="faq-item" key={i}>
                <summary className="faq-item__q">
                  <span>{item.question[locale]}</span>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </summary>
                <p className="faq-item__a">{item.answer[locale]}</p>
              </details>
            ))}
          </div>
        ) : null}

        <div className="info__cards">
          {content.sections.map((section, i) => (
            <section className="info-card" key={i}>
              <h2 className="info-card__title">{section.title[locale]}</h2>
              {section.paragraphs.map((paragraph, j) => (
                <p className="info-card__text" key={j}>
                  {paragraph[locale]}
                </p>
              ))}
            </section>
          ))}
        </div>

        <p className="info__updated">{t('info.updated', { date: '19/12/2026' })}</p>
      </main>
      <Footer />
    </div>
  );
}
