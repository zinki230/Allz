"use client";

import { useRouter } from "next/navigation";
import Onboarding from "@/components/Onboarding";
import { getCatalogSync } from "@/lib/catalog";

export default function BienvenuePage() {
  const router = useRouter();
  return (
    <Onboarding
      slides={getCatalogSync().onboarding}
      force
      onFinish={() => router.push("/")}
    />
  );
}
