import AuthScreen from "@/components/AuthScreen";
import { safeNextPath } from "@/lib/session";

export const metadata = {
  title: "Inscription — Allz",
  description: "Créez votre compte Allz et recevez -10 % sur votre première commande.",
};

export default async function InscriptionPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return <AuthScreen mode="signup" next={safeNextPath(next)} />;
}
