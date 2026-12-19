'use client';

import { useState } from 'react';
import { useLocale } from '@/components/LocaleProvider';
import { useAuth } from '@/components/AuthProvider';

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

/** Formulaire « Laisser un avis » affiché sur la fiche produit pour un compte connecté. */
export default function ReviewForm({ productId }: ReviewFormProps) {
  const { t } = useLocale();
  const { user } = useAuth();
  const [rating, setRating] = useState<number>(0);
  const [comment, setComment] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);

  if (!user) return null;

  const ratingLabels = [
    t('product.rating1'),
    t('product.rating2'),
    t('product.rating3'),
    t('product.rating4'),
    t('product.rating5'),
  ];

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (rating < 1) {
      setError(t('product.reviewErrorRating'));
      setSuccess(false);
      return;
    }
    if (comment.trim().length < 3) {
      setError(t('product.reviewErrorComment'));
      setSuccess(false);
      return;
    }
    setSubmitting(true);
    setError(null);
    setSuccess(false);

    // Simulation d'envoi : remplacer par POST /api/products/{id}/reviews.
    window.setTimeout(() => {
      setSubmitting(false);
      setSuccess(true);
      setRating(0);
      setComment('');
    }, 800);
  }

  return (
    <form
      data-product-id={productId}
      className="review-form"
      onSubmit={submit}
      aria-label={t('product.leaveAReview')}
      noValidate
    >
      <h2 className="review-form__title">{t('product.leaveAReview')}</h2>

      <div className="review-form__field">
        <span className="review-form__label">{t('product.rating')}</span>
        <div className="review-form__stars">
          {Array.from({ length: 5 }, (_, i) => (
            <button
              key={i}
              type="button"
              className={`review-form__star${rating > i ? ' is-selected' : ''}`}
              aria-label={ratingLabels[i]}
              aria-pressed={rating > i}
              onClick={() => {
                setRating(i + 1);
                setError(null);
                setSuccess(false);
              }}
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                stroke="currentColor"
                strokeWidth={1.4}
                aria-hidden="true"
              >
                <path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.6-5.9-3.2-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9z" />
              </svg>
            </button>
          ))}
        </div>
      </div>

      <div className="review-form__field">
        <label className="review-form__label" htmlFor={`review-comment-${productId}`}>
          {t('product.yourComment')}
        </label>
        <textarea
          id={`review-comment-${productId}`}
          value={comment}
          onChange={(e) => {
            setComment(e.target.value);
            setError(null);
            setSuccess(false);
          }}
          placeholder={t('product.enterComment')}
          rows={3}
          disabled={submitting}
        />
      </div>

      <div className="review-form__actions">
        <button type="submit" disabled={submitting} className="review-form__submit">
          {submitting ? t('product.sending') : t('product.submitReview')}
        </button>
        {error ? (
          <p className="review-form__error" role="alert">
            {error}
          </p>
        ) : null}
      </div>

      {success ? (
        <div className="review-form__success" role="status">
          {t('product.reviewSubmitted')}
        </div>
      ) : null}
    </form>
  );
}
