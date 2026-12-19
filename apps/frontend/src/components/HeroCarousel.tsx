'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useLocale } from '@/components/LocaleProvider';
import type { HeroSlide } from '@/lib/catalog';

const DURATION = 900;

export default function HeroCarousel({
  slides,
  shopLabel,
  promosLabel,
}: {
  slides: HeroSlide[];
  shopLabel?: string;
  promosLabel?: string;
}) {
  const { locale, t } = useLocale();
  const real = slides.length;
  const [pos, setPos] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [cycle, setCycle] = useState(0);
  const posRef = useRef(0);
  const touchStart = useRef<number | null>(null);

  const goToPos = useCallback((next: number, withAnimation: boolean) => {
    posRef.current = next;
    setAnimate(withAnimation);
    setPos(next);
  }, []);

  const next = useCallback(() => {
    if (posRef.current >= real) return;
    goToPos(posRef.current + 1, true);
  }, [goToPos, real]);

  const prev = useCallback(() => {
    const current = posRef.current >= real ? 0 : posRef.current;
    goToPos((current - 1 + real) % real, true);
    setCycle((value) => value + 1);
  }, [goToPos, real]);

  const goTo = useCallback(
    (index: number) => {
      goToPos(index, true);
      setCycle((value) => value + 1);
    },
    [goToPos],
  );

  // Après le clone de la première image, on revient sans animation au début.
  useEffect(() => {
    if (real < 2 || pos !== real) return;
    const timer = window.setTimeout(() => goToPos(0, false), DURATION);
    return () => window.clearTimeout(timer);
  }, [goToPos, pos, real]);

  // Réactive la transition avant le prochain défilement automatique.
  useEffect(() => {
    if (animate || real < 2) return;
    const frame = window.requestAnimationFrame(() => setAnimate(true));
    return () => window.cancelAnimationFrame(frame);
  }, [animate, real]);

  // Défilement automatique, relancé après un choix manuel.
  useEffect(() => {
    if (real < 2) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;
    const id = window.setInterval(next, 5000);
    return () => window.clearInterval(id);
  }, [next, real, cycle]);

  // Les contenus peuvent changer depuis le backoffice : on revient au début.
  useEffect(() => {
    if (posRef.current >= real) goToPos(0, false);
  }, [goToPos, real]);

  if (!real) return null;
  const shown = pos >= real ? 0 : pos;
  const current = slides[shown] ?? slides[0];
  if (!current) return null;

  return (
    <section
      className="hero"
      aria-label="Bannière"
      onTouchStart={(event) => {
        touchStart.current = event.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(event) => {
        if (touchStart.current === null) return;
        const end = event.changedTouches[0]?.clientX ?? touchStart.current;
        const delta = end - touchStart.current;
        touchStart.current = null;
        if (Math.abs(delta) < 45 || real < 2) return;
        if (delta < 0) {
          next();
          setCycle((value) => value + 1);
        } else {
          prev();
        }
      }}
    >
      <div className="hero__bg" aria-hidden="true">
        <div
          className="hero__slides"
          style={{
            transform: `translateX(-${pos * 100}%)`,
            transition: animate ? `transform ${DURATION}ms cubic-bezier(0.22, 1, 0.36, 1)` : 'none',
          }}
        >
          {slides.map((slide, index) => (
            <div className={`hero__slide${index === shown ? ' is-active' : ''}`} key={index}>
              <img
                src={slide.image}
                alt=""
                decoding="async"
                fetchPriority={index === 0 ? 'high' : 'auto'}
              />
            </div>
          ))}
          {real > 1 ? (
            <div className="hero__slide" aria-hidden="true">
              <img src={slides[0]?.image ?? ''} alt="" decoding="async" />
            </div>
          ) : null}
        </div>
        <span className="hero__scrim" />
      </div>

      <div className="wrap hero__content">
        <div className="hero__copy" key={shown}>
          <h1 className="hero__title">{current.title[locale]}</h1>
          <p className="hero__sub">{current.sub[locale]}</p>
        </div>
        <div className="cta-row">
          <Link className="btn btn--ghost" href={current.href || '/boutique'}>
            {shopLabel || t('home.heroShop')}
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
            {promosLabel || t('home.heroPromos')}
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

        {real > 1 ? (
          <div className="hero__dots" role="tablist" aria-label="Bannière">
            {slides.map((_, index) => (
              <button
                key={index}
                type="button"
                role="tab"
                aria-selected={index === shown}
                aria-label={t('home.slideLabel', { n: index + 1 })}
                className={`hero__dot${index === shown ? ' is-active' : ''}`}
                onClick={() => goTo(index)}
              />
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
