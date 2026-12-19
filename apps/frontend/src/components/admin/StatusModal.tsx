'use client';

type StatusModalProps = {
  ok: boolean;
  title: string;
  onClose: () => void;
};

export default function StatusModal({ ok, title, onClose }: StatusModalProps) {
  return (
    <div className="admin-modal" role="dialog" aria-modal="true" aria-label={title}>
      <div className="admin-status">
        <p className="admin-status__title">{title}</p>
        <span className={`admin-status__icon ${ok ? 'is-ok' : 'is-ko'}`} aria-hidden="true">
          {ok ? (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={3.2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          ) : (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={3.2}
              strokeLinecap="round"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          )}
        </span>
        <button
          className="admin-btn admin-btn--solid admin-status__btn"
          type="button"
          onClick={onClose}
        >
          Fermer
        </button>
      </div>
    </div>
  );
}
