import type { Metadata } from "next";
import { Barlow, Inter, Montserrat } from "next/font/google";
import AuthProvider from "@/components/AuthProvider";
import LocaleProvider from "@/components/LocaleProvider";
import "./globals.css";

const barlow = Barlow({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-brand",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Allz — Boutique de chaussures",
  description: "Chaussures pour femmes, hommes et enfants. Collections, nouveautés et promotions.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="fr"
      className={`${barlow.variable} ${inter.variable} ${montserrat.variable}`}
    >
      <body>
        <LocaleProvider>
          <AuthProvider>{children}</AuthProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}