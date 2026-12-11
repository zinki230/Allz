"use client";

import { useEffect } from "react";

/**
 * Enregistre le service worker (public/sw.js).
 * Uniquement en production : en développement, un cache persistant masquerait
 * les modifications. Tester avec `./scripts/start.sh build` puis `prod`.
 */
export default function PwaRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    const register = () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        /* installation refusée (HTTP, navigateur non compatible) : sans effet sur le site */
      });
    };

    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }, []);

  return null;
}
