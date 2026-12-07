"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import type { OnboardingSlide } from "@/lib/catalog";

export const ONBOARDED_KEY = "allz_onboarded";

/**
 * Écran de lancement + 3 écrans de bienvenue (maquette mobile).
 * Affiché au premier lancement de la PWA ou sur petit écran, avant l'accueil.
 */
export default function Onboarding({
  slides,
  force = false,
  onFinish,
}: {
  slides: OnboardingSlide[];
  force?: boolean;
  onFinish?: () => void;
}) {
  const { locale, t } = useLocale();
  const [phase, setPhase] = useState<"launch" | number>("launch");

  useEffect(() => {
    if (phase !== "launch" || force) return;
    const timer = window.setTimeout(() => setPhase(0), 1100);
    return () => window.clearTimeout(timer);
  }, [phase, force]);

  function finish() {
    window.localStorage.setItem(ONBOARDED_KEY, "1");
    onFinish?.();
  }

  if (!force && phase === "launch") {
    return (
      <div className="onb onb--launch" role="dialog" aria-label={t("onboarding.label")}>
        <div className="onb__launch">
          <img src="/images/logo.png" alt="" width={185} height={185} />
          <span className="onb__launch-name">Allz</span>
        </div>
      </div>
    );
  }

  const index = force ? (typeof phase === "number" ? phase : 0) : (phase as number);
  const slide = slides[index];
  if (!slide) return null;

  const last = index === slides.length - 1;

  function next() {
    if (last) finish();
    else setPhase(index + 1);
  }

  return (
    <div className="onb" role="dialog" aria-label={t("onboarding.label")}>
      <div className="onb__brand">
        <img src="/images/logo.png" alt="" width={36} height={36} />
        <span>Allz</span>
      </div>

      <div className="onb__stage">
        <span className="onb__circle" aria-hidden="true" />
        <img className="onb__image" src={slide.image} alt="" width={305} height={405} />
      </div>

      <div className="onb__dots" aria-hidden="true">
        {slides.map((_, i) => (
          <span key={i} className={i === index ? "is-active" : ""} />
        ))}
      </div>

      <h1 className="onb__title">{slide.title[locale]}</h1>
      <p className="onb__sub">{slide.sub[locale]}</p>

      <div className="onb__actions">
        <button className="onb__next" type="button" onClick={next}>
          {last ? t("onboarding.start") : t("onboarding.next")}
        </button>
        {last ? null : (
          <button className="onb__skip" type="button" onClick={finish}>
            {t("onboarding.skip")}
          </button>
        )}
      </div>
    </div>
  );
}
