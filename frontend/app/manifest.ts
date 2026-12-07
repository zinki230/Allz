import type { MetadataRoute } from "next";

/**
 * Manifeste PWA : l'onboarding mobile sert d'écran de lancement quand le site
 * est installé (mode standalone).
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Allz — Boutique de chaussures",
    short_name: "Allz",
    description:
      "Chaussures pour femmes, hommes et enfants. Collections, nouveautés et promotions.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#ff8500",
    lang: "fr",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
