/** Optional read markers are local to this browser, and never contain a child's name. */
const KEY = 'digiheritage-family-read-v1';
export function readFamilyMarkers(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
  } catch { return []; }
}
export function writeFamilyMarkers(ids: string[]): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(ids)); return true; }
  catch { return false; }
}
