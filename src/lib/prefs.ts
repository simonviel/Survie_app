export function pref<T>(cle: string, defaut: T): T {
  try {
    const v = localStorage.getItem('survie.' + cle);
    return v === null ? defaut : (JSON.parse(v) as T);
  } catch { return defaut; }
}
/** Prévenus après chaque écriture : le partage note quand chaque chose a changé. */
export const surEcriture = new Set<(cle: string) => void>();
export function setPref(cle: string, v: unknown) { localStorage.setItem('survie.' + cle, JSON.stringify(v)); surEcriture.forEach((f) => f(cle)); }
