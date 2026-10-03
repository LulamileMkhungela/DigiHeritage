import type { PackFile } from './pack';
import { packFileName, packToBlob } from './pack';

export type ShareOutcome = 'shared' | 'downloaded' | 'cancelled';

/**
 * Hand a pack to the operating system. On Android this opens the share sheet,
 * which offers Quick Share / Nearby Share (Bluetooth + Wi-Fi Direct, no
 * internet needed), Bluetooth, WhatsApp, email, Files/SD card, etc.
 * Desktop browsers fall back to a normal file download (copy to USB).
 */
export async function shareOrDownload(pack: PackFile): Promise<ShareOutcome> {
  const name = packFileName(pack);
  const blob = packToBlob(pack);
  // Many share targets only accept well-known MIME types, so declare JSON.
  const file = new File([blob], name, { type: 'application/json' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: 'DigiHeritage pack', text: `${pack.items.length} heritage items from ${pack.sender.name}` });
      return 'shared';
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return 'cancelled';
      // fall through to download
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return 'downloaded';
}

/** Share plain text (e.g. an Igama result). Falls back to the clipboard. */
export async function shareText(text: string, title = 'DigiHeritage'): Promise<'shared' | 'copied' | 'cancelled' | 'failed'> {
  if (navigator.share) {
    try {
      await navigator.share({ title, text });
      return 'shared';
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return 'cancelled';
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch {
    return 'failed';
  }
}

/** Share or download any file (images, calendar files…). */
export async function shareFile(blob: Blob, name: string, title = 'DigiHeritage'): Promise<ShareOutcome> {
  const file = new File([blob], name, { type: blob.type });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title });
      return 'shared';
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return 'cancelled';
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return 'downloaded';
}
