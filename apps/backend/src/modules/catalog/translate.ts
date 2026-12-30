/**
 * Traduction automatique FR → EN des descriptions produit.
 * Utilise l'API gratuite MyMemory (sans clé). En cas d'échec, retourne null :
 * le frontend retombe alors sur le texte français.
 */
const MAX_CHUNK = 450;

function splitIntoChunks(text: string): string[] {
  const sentences = text.match(/[^.!?\n]+[.!?]*\s*/g) ?? [text];
  const chunks: string[] = [];
  let current = '';
  for (const sentence of sentences) {
    if ((current + sentence).length > MAX_CHUNK && current.trim()) {
      chunks.push(current.trim());
      current = '';
    }
    if (sentence.length > MAX_CHUNK) {
      for (let i = 0; i < sentence.length; i += MAX_CHUNK) {
        chunks.push(sentence.slice(i, i + MAX_CHUNK).trim());
      }
      continue;
    }
    current += sentence;
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks.filter(Boolean);
}

export async function translateToEnglish(text: string): Promise<string | null> {
  const trimmed = text.trim();
  if (!trimmed) return null;
  try {
    const chunks = splitIntoChunks(trimmed);
    const translated: string[] = [];
    for (const chunk of chunks) {
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=fr|en`;
      const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!response.ok) return null;
      const data = (await response.json()) as {
        responseData?: { translatedText?: string };
        responseStatus?: number | string;
      };
      const value = data.responseData?.translatedText?.trim();
      if (!value || Number(data.responseStatus ?? 200) !== 200) return null;
      translated.push(value);
    }
    return translated.join(' ');
  } catch {
    return null;
  }
}
