'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useLocale } from '@/features/locale/components/LocaleProvider';
import type { HeroSlide } from '@/features/catalog/lib/catalog';

const DURATION = 900;

export default function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const { locale, t } = useLocale();

  useEffect(() => {
    const track = trackRef.current;
    if (!track || slides.length < 2) return;

    const realCount = slides.length;
    let index = 0;
    let resetTimer: ReturnType<typeof setTimeout> | undefined;

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const moveTo = (i: number) => {
      track.style.transform = `translateX(-${i * 100}%)`;
    };

    const advance = () => {
      index += 1;
      moveTo(index);
      setActive(index === realCount ? 0 : index);
      if (index === realCount) {
        resetTimer = setTimeout(() => {
          index = 0;
          track.style.transition = 'none';
          moveTo(0);
          // force reflow before restoring the transition
          void track.offsetWidth;
          track.style.transition = '';
        }, DURATION);
      }
    };

    if (!reduced) {
      const id = setInterval(advance, 5000);
      return () => {
        clearInterval(id);
        if (resetTimer) clearTimeout(resetTimer);
      };
    }

    return undefined;
  }, [slides.length]);

  if (!slides.length) return null;
  const firstSlide = slides[0];
  if (!firstSlide) return null;
  const current = slides[Math.min(active, slides.length - 1)] ?? firstSlide;

  return (
    <section className="hero" aria-label="Bannière">
      <div className="hero__bg" aria-hidden="true">
        <div className="hero__slides" ref={trackRef}>
          {slides.map((slide, i) => (
            <div className={`hero__slide${i === 0 ? ' is-active' : ''}`} key={slide.image}>
              <img src={slide.image} alt="" />
            </div>
          ))}
          <div className="hero__slide" aria-hidden="true">
            <img src={firstSlide.image} alt="" />
          </div>
        </div>
        <span className="hero__scrim" />
      </div>
      <div className="wrap hero__content">
        <h1 className="hero__title">{current.title[locale]}</h1>
        <p className="hero__sub">{current.sub[locale]}</p>
        <div className="cta-row">
          <Link className="btn btn--ghost" href={current.href}>
            {t('home.heroShop')}
            <svg
              className="btn__icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12h13M12 5l7 7-7 7" />
            </svg>
          </Link>
          <Link className="btn btn--solid" href="/boutique">
            {t('home.heroPromos')}
            <svg
              className="btn__icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12h13M12 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  );
}
