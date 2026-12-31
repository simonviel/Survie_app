// Petit accès IndexedDB : tout ce que l'app garde sur le téléphone passe ici.
type Store = 'tuiles' | 'zones' | 'messages' | 'points' | 'coffre' | 'trajets' | 'images' | 'notices';
let promesse: Promise<IDBDatabase> | null = null;

function ouvrir(): Promise<IDBDatabase> {
  promesse ??= new Promise((ok, ko) => {
    const r = indexedDB.open('survie', 4);
    r.onupgradeneeded = (e) => {
      if (e.oldVersion < 1) {
        r.result.createObjectStore('tuiles');
        for (const s of ['zones', 'messages', 'points']) r.result.createObjectStore(s, { keyPath: 'id' });
      }
      if (e.oldVersion < 2) r.result.createObjectStore('coffre', { keyPath: 'id' });
      if (e.oldVersion < 3) for (const s of ['trajets', 'images']) r.result.createObjectStore(s, { keyPath: 'id' });
      if (e.oldVersion < 4) r.result.createObjectStore('notices', { keyPath: 'id' });
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => { promesse = null; ko(r.error); };
  });
  return promesse;
}

async function tx<T>(store: Store, mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T> {
  const db = await ouvrir();
  return new Promise((ok, ko) => {
    const t = db.transaction(store, mode);
    const r = f(t.objectStore(store));
    t.oncomplete = () => ok((r ? r.result : undefined) as T);
    t.onerror = () => ko(t.error);
    t.onabort = () => ko(t.error);
  });
}

export const lire = <T>(s: Store, id: string) => tx<T | undefined>(s, 'readonly', (o) => o.get(id));
export const tout = <T>(s: Store) => tx<T[]>(s, 'readonly', (o) => o.getAll());
export const ecrire = (s: Store, v: unknown, cle?: string) => tx<unknown>(s, 'readwrite', (o) => { o.put(v, cle); });
export const effacer = (s: Store, ids: string[]) => tx<unknown>(s, 'readwrite', (o) => { for (const i of ids) o.delete(i); });
export const cles = (s: Store) => tx<IDBValidKey[]>(s, 'readonly', (o) => o.getAllKeys());
