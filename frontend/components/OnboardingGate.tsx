"use client";

import { useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Onboarding, { ONBOARDED_KEY } from "@/components/Onboarding";
import { getCatalogSync } from "@/lib/catalog";

const VISIBILITY_EVENT = "allz:onboarding";

function subscribe(onChange: () => void): () => void {
  window.addEventListener(VISIBILITY_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(VISIBILITY_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function shouldShow(): boolean {
  if (window.localStorage.getItem(ONBOARDED_KEY) === "1") return false;

  /* L'onboarding ne s'affiche qu'en PWA installée (mode standalone), jamais
     dans le navigateur — même sur mobile. */
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

  return standalone;
}

/**
 * Premier lancement en PWA installée uniquement : l'onboarding s'affiche une
 * seule fois en mode standalone (application installée), jamais dans le
 * navigateur. Le passage est mémorisé dans le navigateur.
 */
export default function OnboardingGate() {
  const router = useRouter();
  const open = useSyncExternalStore(subscribe, shouldShow, () => false);

  if (!open) return null;

  return (
    <Onboarding
      slides={getCatalogSync().onboarding}
      onFinish={() => {
        window.dispatchEvent(new Event(VISIBILITY_EVENT));
        router.refresh();
      }}
    />
  );
}
