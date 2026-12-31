import { materiel, MATERIEL_GUIDES, type Materiel } from '../content/materiel';
import type { Guide } from '../content/types';
import { endroit, inventaire, perime, type Article } from './inventaire';
import { normaliser } from './recherche';

/** Un endroit où l'objet est noté. */
export interface Place { lieu: string; ou: string; qte: number; nom: string; perime: boolean; loin: boolean; sac: boolean }
export interface Trouve { m: Materiel; /** Étape du guide, à partir de 0. */ etape: number; places: Place[]; /** Trousses où il pourrait se trouver, sans que ce soit noté. */ trousses: Place[] }

/** Type choisi dans l'inventaire pour un matériel qui n'en avait pas. */
export const typeDe = (m: Materiel) => m.connu ?? `mat-${m.id}`;
const convient = (a: Article, m: Materiel) => a.qte > 0 && (a.type === typeDe(m) || !!m.types?.includes(a.type) || !!m.inv?.test(normaliser(a.nom)));

/** Un endroit ne se dit qu'une fois, même s'il contient trois paquets de piles. */
function places(l: Article[]): Place[] {
  return l.map((a) => {
    const c = inventaire.contenant(endroit(a)), p = c && inventaire.proprietaire(c), tour = inventaire.chaine(endroit(a)), nom = inventaire.chemin(endroit(a));
    return { lieu: p && !normaliser(nom).includes(normaliser(p.nom)) ? `${nom} (${p.nom})` : nom, ou: tour.find((x) => x.ou)?.ou ?? '', qte: a.qte, nom: a.nom, perime: perime(a), loin: tour.some((x) => x.loin), sac: c?.genre === 'sac' };
  }).sort((a, b) => +a.loin - +b.loin || +a.perime - +b.perime || +b.sac - +a.sac).filter((x, i, t) => t.findIndex((y) => y.lieu === x.lieu && y.ou === x.ou) === i);
}
export function materielDe(g: Pick<Guide, 'id' | 'etapes'>, articles = inventaire.articles): Trouve[] {
  const etapes = g.etapes.map(normaliser);
  return (MATERIEL_GUIDES[g.id as keyof typeof MATERIEL_GUIDES] ?? []).map((id) => {
    const m = materiel(id), l = places(articles.filter((a) => convient(a, m)));
    return { m, etape: etapes.findIndex((e) => m.geste.test(e)), places: l, trousses: l.length || !m.trousse ? [] : places([...articles.filter((a) => a.type === 'soins' && a.qte > 0), ...inventaire.trousses()]) };
  });
}
