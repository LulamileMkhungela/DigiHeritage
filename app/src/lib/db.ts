import type { ArchiveItem } from '../types';

// Minimal promise wrapper around IndexedDB. Everything the user creates lives
// here first (offline-first); syncing and peer sharing are layered on top.

const DB_NAME = 'digiheritage';
const DB_VERSION = 1;

let dbPromise: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('items')) {
        const store = db.createObjectStore('items', { keyPath: 'id' });
        store.createIndex('lang', 'lang');
        store.createIndex('kind', 'kind');
      }
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function tx<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(store, mode);
        const req = fn(t.objectStore(store));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      }),
  );
}

export const db = {
  allItems: () => tx<ArchiveItem[]>('items', 'readonly', (s) => s.getAll() as IDBRequest<ArchiveItem[]>),
  getItem: (id: string) => tx<ArchiveItem | undefined>('items', 'readonly', (s) => s.get(id)),
  putItem: (item: ArchiveItem) => tx('items', 'readwrite', (s) => s.put(item)),
  deleteItem: (id: string) => tx('items', 'readwrite', (s) => s.delete(id)),
  get: <T>(key: string) => tx<T | undefined>('kv', 'readonly', (s) => s.get(key)),
  set: <T>(key: string, value: T) => tx('kv', 'readwrite', (s) => s.put(value, key)),
  /** Testing helper. */
  async reset() {
    const d = await open();
    d.close();
    dbPromise = null;
    await new Promise<void>((res, rej) => {
      const r = indexedDB.deleteDatabase(DB_NAME);
      r.onsuccess = () => res();
      r.onerror = () => rej(r.error);
    });
  },
};
