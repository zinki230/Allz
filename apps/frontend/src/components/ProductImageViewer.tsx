'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { useLocale } from '@/components/LocaleProvider';

export default function ProductImageViewer({
  images,
  name,
  initialIndex,
  onIndexChange,
  onClose,
}: {
  images: string[];
  name: string;
  initialIndex: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const dialog = useRef<HTMLDialogElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const current = useRef(initialIndex);
  const [index, setIndex] = useState(initialIndex);
  const [zoomed, setZoomed] = useState(false);

  useLayoutEffect(() => {
    const modal = dialog.current;
    const slides = track.current;
    if (!modal || !slides) return;
    modal.showModal();
    slides.scrollLeft = current.current * slides.clientWidth;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const resize = () => {
      slides.scrollLeft = current.current * slides.clientWidth;
    };
    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      modal.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  function update(next: number) {
    if (next === current.current) return;
    current.current = next;
    setIndex(next);
    setZoomed(false);
    onIndexChange(next);
  }

  function goTo(next: number) {
    const slides = track.current;
    if (!slides || next < 0 || next >= images.length) return;
    update(next);
    slides.scrollTo({ left: next * slides.clientWidth, behavior: 'auto' });
  }

  return (
    <dialog
      ref={dialog}
      className="product-viewer"
      aria-label={t('product.imageGallery')}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          goTo(current.current + (event.key === 'ArrowRight' ? 1 : -1));
        }
      }}
    >
      <header className="product-viewer__header">
        <div>
          <strong>{name}</strong>
          <span aria-live="polite">
            {index + 1} / {images.length}
          </span>
        </div>
        <div className="product-viewer__tools">
          <button
            type="button"
            onClick={() => setZoomed(!zoomed)}
            aria-label={t(zoomed ? 'product.zoomOut' : 'product.zoomIn')}
            aria-pressed={zoomed}
          >
            {zoomed ? '−' : '+'}
          </button>
          <button type="button" onClick={onClose} aria-label={t('product.sizeDialogClose')}>
            ×
          </button>
        </div>
      </header>
      <div className="product-viewer__stage">
        <div
          className="product-viewer__track"
          ref={track}
          onScroll={(event) => {
            const element = event.currentTarget;
            if (element.clientWidth) {
              update(
                Math.max(
                  0,
                  Math.min(images.length - 1, Math.round(element.scrollLeft / element.clientWidth)),
                ),
              );
            }
          }}
        >
          {images.map((src, i) => (
            <div className="product-viewer__slide" key={`${src}-${i}`}>
              <div
                className={`product-viewer__image-area${zoomed && i === index ? ' is-zoomed' : ''}`}
              >
                <img
                  src={src}
                  alt={`${name} — ${i + 1}`}
                  loading={i === initialIndex ? 'eager' : 'lazy'}
                />
              </div>
            </div>
          ))}
        </div>
        {images.length > 1 && (
          <>
            <button
              className="product-viewer__arrow product-viewer__arrow--prev"
              type="button"
              disabled={index === 0}
              onClick={() => goTo(index - 1)}
              aria-label={t('product.previousImage')}
            >
              ‹
            </button>
            <button
              className="product-viewer__arrow product-viewer__arrow--next"
              type="button"
              disabled={index === images.length - 1}
              onClick={() => goTo(index + 1)}
              aria-label={t('product.nextImage')}
            >
              ›
            </button>
          </>
        )}
      </div>
      {images.length > 1 && (
        <div className="product-viewer__thumbs">
          {images.map((src, i) => (
            <button
              type="button"
              key={`${src}-${i}`}
              aria-label={`${t('product.imageGallery')} ${i + 1}`}
              aria-pressed={i === index}
              onClick={() => goTo(i)}
            >
              <img src={src} alt="" />
            </button>
          ))}
        </div>
      )}
    </dialog>
  );
}
