import { normaliser } from './recherche';
import { pref, setPref } from './prefs';

/** Signal de contrainte : deux mots choisis par la famille, glissés dans un message ordinaire. Ce code est public, donc rien de fixe ici.
    Les mots ne sont gardés que sous forme d'empreinte, et l'app ne dit jamais s'ils sont réglés : qui fouille le cell ne doit rien y voir. */
interface Garde { sel: string; h: [string, string] }
const mots = (t: string) => normaliser(t).split(' ').filter(Boolean);
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const empreinte = async (sel: string, m: string) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${sel}|${m}`)));
/** Les mots donnés en exemple à l'écran, et ceux qu'on écrit sans y penser. */
const TROP_CONNUS = new Set('cannelle trombone aide help secours danger urgence police bonjour salut merci bien maison famille mission exercice appel toujours jamais demain hier aujourd'.split(' '));

/** Null si les deux mots conviennent, sinon ce qui cloche. dejaDits : les messages gardés. */
export function refus(a: string, b: string, dejaDits: string[]): string | null {
  const x = mots(a), y = mots(b);
  if (x.length !== 1 || y.length !== 1) return 'Un seul mot par case.';
  if (x[0].length < 5 || y[0].length < 5) return 'Au moins 5 lettres par mot : un mot court finit par arriver par hasard.';
  if (x[0] === y[0]) return 'Deux mots différents.';
  if (TROP_CONNUS.has(x[0]) || TROP_CONNUS.has(y[0])) return 'Trop courant, ou donné en exemple. Choisis un mot que vous n’écrivez jamais.';
  const dits = new Set(dejaDits.flatMap(mots)), deja = [x[0], y[0]].find((m) => dits.has(m));
  return deja ? `« ${deja} » est déjà dans tes messages. Choisis un mot que vous n’écrivez jamais.` : null;
}
export const signal = {
  async regler(a: string, b: string) { const sel = crypto.randomUUID(); setPref('motsConvenus', { sel, h: [await empreinte(sel, mots(a)[0]), await empreinte(sel, mots(b)[0])] } satisfies Garde); },
  effacer() { setPref('motsConvenus', null); },
  /** Les deux mots sont là, dans n'importe quel ordre. « Exercice » en premier : on s'exerce. */
  async lire(texte: string): Promise<'alerte' | 'exercice' | null> {
    const g = pref<Garde | null>('motsConvenus', null), l = mots(texte); if (!g || l.length < 2) return null;
    const e = new Set(await Promise.all([...new Set(l)].map((m) => empreinte(g.sel, m))));
    return g.h.every((h) => e.has(h)) ? (l[0] === 'exercice' ? 'exercice' : 'alerte') : null;
  },
};
