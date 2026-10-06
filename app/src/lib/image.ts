/**
 * Downscale and re-encode a photo on the device before storing or sharing it.
 * A 12-megapixel phone photo (3–5 MB) becomes ~60–150 KB — small enough to
 * travel in a heritage pack over Bluetooth or WhatsApp.
 */
export async function compressImage(file: Blob, maxDim = 800, quality = 0.75): Promise<{ blob: Blob; mime: string; width: number; height: number }> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('Could not read this image.'));
      i.src = url;
    });
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('This browser cannot process images.');
    ctx.drawImage(img, 0, 0, width, height);
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Image encoding failed.'))), 'image/jpeg', quality),
    );
    return { blob, mime: 'image/jpeg', width, height };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Object URL hook-free helper: caches one URL per blob for the session. */
const cache = new WeakMap<Blob, string>();
export function blobUrl(blob: Blob): string {
  let u = cache.get(blob);
  if (!u) {
    u = URL.createObjectURL(blob);
    cache.set(blob, u);
  }
  return u;
}
