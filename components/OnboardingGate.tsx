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

  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

  return standalone || window.matchMedia("(max-width: 720px)").matches;
}

/**
 * Premier lancement : en PWA (mode standalone) ou sur petit écran, l'onboarding
 * s'affiche une seule fois — le passage est mémorisé dans le navigateur.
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
