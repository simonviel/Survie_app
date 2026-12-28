export function pref<T>(cle: string, defaut: T): T {
  try {
    const v = localStorage.getItem('survie.' + cle);
    return v === null ? defaut : (JSON.parse(v) as T);
  } catch { return defaut; }
}
export function setPref(cle: string, v: unknown) { localStorage.setItem('survie.' + cle, JSON.stringify(v)); }
