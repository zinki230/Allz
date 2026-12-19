'use client';

/**
 * Prépare une image choisie dans le backoffice pour le stockage local.
 * L'image est redimensionnée et compressée dans le navigateur afin de rester
 * légère dans `localStorage` (les photos d'accueil peuvent être lourdes).
 */
function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error("Lecture de l'image impossible."));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Image illisible.'));
    image.src = src;
  });
}

export async function optimizeImageFile(
  file: File,
  maxSide = 1600,
  maxBytes = 600_000,
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Choisissez un fichier image.');
  }
  if (file.size > 12_000_000) {
    throw new Error('Image trop lourde (12 Mo maximum).');
  }

  const dataUrl = await readFile(file);
  if (file.type === 'image/svg+xml' || file.type === 'image/gif') {
    if (dataUrl.length > maxBytes) {
      throw new Error('Image trop lourde pour le stockage local.');
    }
    return dataUrl;
  }

  const image = await loadImage(dataUrl);
  const scale = Math.min(1, maxSide / Math.max(image.naturalWidth || 1, image.naturalHeight || 1));
  const width = Math.max(1, Math.round((image.naturalWidth || 1) * scale));
  const height = Math.max(1, Math.round((image.naturalHeight || 1) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return dataUrl;
  context.drawImage(image, 0, 0, width, height);

  let quality = 0.86;
  let output = canvas.toDataURL('image/webp', quality);
  while (output.length > maxBytes && quality > 0.45) {
    quality -= 0.12;
    output = canvas.toDataURL('image/webp', quality);
  }
  return output;
}
