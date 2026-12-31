'use client';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="app-error" role="alert">
      <div className="app-error__panel">
        <p className="app-error__eyebrow">Allz</p>
        <h1>La page est momentanément indisponible</h1>
        <p>Le catalogue n’a pas pu être chargé. Réessaie dans un instant.</p>
        <button className="btn btn--solid" type="button" onClick={reset}>
          Réessayer
        </button>
      </div>
    </main>
  );
}
