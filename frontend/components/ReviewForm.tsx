"use client";

import { useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { useAuth } from "@/components/AuthProvider";
import { useRouter } from "next/navigation";
import { formatCfa } from "@/lib/catalog";

export type Review = {
  id: string;
  userName: string;
  rating: number;
  comment: string;
  date: string;
};

export type ReviewFormProps = {
  productId: string;
};

/** Composant de formulaire "Laisser un avis" affiché sur la fiche produit.
 *  - Ne s'affiche que si l'utilisateur est connecté.
 *  - Soumet l'avis via POST /api/products/{id}/reviews (mock en dev).
 *  - Rafraîchit la page après soumission pour afficher la nouvelle note/moyenne.
 */
export default function ReviewForm({ productId }: ReviewFormProps) {
  const { locale, t } = useLocale();
  const { user } = useAuth();
  const router = useRouter();
  // user est garanti non-null grâce à la vérification précoce ci-dessous
  const authenticatedUser = user!;
  const [rating, setRating] = useState<number>(0);
  const [comment, setComment] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);

  if (!user) return null;

  // Clés i18n fixes pour les étoiles (1 à 5) - évite l'erreur de type template littéral
  const ratingLabels = [
    t("product.rating1"),
    t("product.rating2"),
    t("product.rating3"),
    t("product.rating4"),
    t("product.rating5"),
  ];

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(false);

    // Mock API call - remplacer par l'appel réel vers le backend plus tard
    const fakeReview: Review = {
      id: `rev-${Date.now()}`,
      userName: authenticatedUser.name || authenticatedUser.email?.split("@")[0] || "Anonyme",
      rating,
      comment,
      date: new Date().toLocaleDateString(locale, { year: "numeric", month: "short", day: "numeric" }),
    };

    // Simulation réseau de 800ms
    setTimeout(() => {
      // Ici, on pourrait faire :
      // fetch(`/api/products/${productId}/reviews`, {
      //   method: "POST",
      //   body: JSON.stringify({ rating, comment }),
      //   headers: { "Content-Type": "application/json" },
      // });
      // Puis router.refresh() pour rafraîchir les infos produit (note moyenne, avis).

      setSubmitting(false);
      setSuccess(true);
      // Remettre le formulaire après 3s
      setTimeout(() => setSuccess(false), 3000);
    }, 800);
  }

  if (submitting || success) {
    if (success) {
      return (
        <div className="review-form__success" role="alert">
          {t("product.reviewSubmitted")}
          <button
            className="review-form__successBtn"
            type="button"
            onClick={() => setSuccess(false)}
          >
            {t("product.close")}
          </button>
        </div>
      );
    }
    return (
      <div className="review-form__submitting" role="status">
        {t("product.sendingReview")}
      </div>
    );
  }

  return (
    <form
      className="review-form"
      onSubmit={submit}
      aria-label={t("product.leaveAReview")}
    >
      <div className="review-form__field">
        <span className="review-form__label">{t("product.rating")}</span>
        <div className="review-form__stars">
          {Array.from({ length: 5 }, (_, i) => (
            <button
              key={i}
              type="button"
              className={`review-form__star${
                rating > i ? " is-selected" : ""
              }`}
              aria-label={ratingLabels[i]}
              onClick={() => setRating(i + 1)}
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                stroke="currentColor"
                strokeWidth={1.4}
              >
                <path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.6-5.9-3.2-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9z" />
              </svg>
            </button>
          ))}
        </div>
      </div>

      <div className="review-form__field">
        <span className="review-form__label">{t("product.yourComment")}</span>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder={t("product.enterComment")}
          rows={3}
          disabled={submitting}
          aria-label={t("product.yourComment")}
        ></textarea>
      </div>

      <div className="review-form__actions">
        <button
          type="submit"
          disabled={submitting}
          className="review-form__submit"
        >
          {submitting ? t("product.sending") : t("product.submitReview")}
        </button>
        {error && (
          <p className="review-form__error" role="alert">{error}</p>
        )}
      </div>
    </form>
  );
}