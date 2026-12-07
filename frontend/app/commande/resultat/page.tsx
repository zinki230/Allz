import OrderResult from "@/components/OrderResult";

export const metadata = {
  title: "Confirmation — Allz",
};

export default async function ResultatPage({
  searchParams,
}: {
  searchParams: Promise<{ statut?: string }>;
}) {
  const { statut } = await searchParams;
  return <OrderResult success={statut !== "echec"} />;
}
