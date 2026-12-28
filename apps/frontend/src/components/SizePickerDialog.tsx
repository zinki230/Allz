'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useLocale } from '@/components/LocaleProvider';

export default function SizePickerDialog({
  sizes,
  onClose,
  onConfirm,
}: {
  sizes: number[];
  onClose: () => void;
  onConfirm: (size: number) => void;
}) {
  const { t } = useLocale();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const [selected, setSelected] = useState<number | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="size-dialog"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="size-dialog__content">
        <button
          type="button"
          className="size-dialog__close"
          aria-label={t('product.sizeDialogClose')}
          onClick={onClose}
        >
          ×
        </button>
        <span className="size-dialog__icon" aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m3 16 13-13 5 5L8 21zM13 6l2 2M10 9l2 2M7 12l2 2M4 15l2 2" />
          </svg>
        </span>
        <h2 id={titleId}>{t('product.sizeDialogTitle')}</h2>
        <p id={descriptionId}>{t('product.sizeDialogText')}</p>
        <div className="size-dialog__sizes" role="group" aria-label={t('product.size')}>
          {sizes.map((size) => (
            <button
              key={size}
              type="button"
              aria-pressed={selected === size}
              className={selected === size ? 'is-selected' : undefined}
              onClick={() => setSelected(size)}
            >
              {size}
            </button>
          ))}
        </div>
        {!sizes.length && <p>{t('product.sizeDialogUnavailable')}</p>}
        <button
          type="button"
          className="size-dialog__confirm"
          disabled={selected === null || !sizes.includes(selected)}
          onClick={() => {
            if (selected !== null && sizes.includes(selected)) onConfirm(selected);
          }}
        >
          {t('product.sizeDialogConfirm')}
        </button>
      </div>
    </dialog>
  );
}
