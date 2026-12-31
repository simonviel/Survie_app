import { Capacitor, registerPlugin } from '@capacitor/core';
import type { Appareil, Notice } from '../content/appareils';
import { ecrire, effacer, lire } from './db';
import { maj } from './maj';
import { pref, setPref } from './prefs';

/** Guides d'utilisation gardés sur le téléphone, lisibles sans réseau. La fiche est dans les réglages, le PDF dans la base. */
export interface Garde { id: string; nom: string; octets: number; url?: string; langue?: string; fr?: number; note?: string; /** Appareil connu, ou l'article de l'inventaire. */ appareil?: string; article?: string; /** Le modèle n'est pas écrit dans le document. */ doute?: boolean }
interface Recu { chemin?: string; octets?: number; url?: string }
/** Les sites des fabricants refusent une page web : c'est Android qui télécharge (NoticesPlugin.kt). */
const natif = registerPlugin<{ telecharger(o: { url: string }): Promise<Recu>; chercher(o: { q: string }): Promise<Recu>; jeter(): Promise<void> }>('Notices');
const MAX = 60 * 1048576;
export const estPdf = (d: Uint8Array) => new TextDecoder('latin1').decode(d.subarray(0, 1024)).includes('%PDF-');

export const notices = {
  disponible: Capacitor.isNativePlatform(),
  liste: pref<Garde[]>('notices', []),
  /** Une seule à la fois. */
  enCours: '',
  de(article: { id?: string }, a?: Appareil) { return this.liste.filter((g) => (a && g.appareil === a.id) || (article.id && g.article === article.id)); },
  manquantes(a: Appareil) { return a.notices.filter((n) => !this.liste.some((g) => g.url === n.url && g.appareil === a.id)); },
  async garder(d: Uint8Array, g: Omit<Garde, 'id' | 'octets'>): Promise<Garde> {
    if (d.length > MAX) throw new Error('Ce guide dépasse 60 Mo.');
    if (!estPdf(d)) throw new Error('Ce fichier n’est pas un PDF.');
    const x: Garde = { ...g, id: crypto.randomUUID(), octets: d.length };
    await ecrire('notices', { id: x.id, d });
    this.liste = [...this.liste, x]; setPref('notices', this.liste);
    return x;
  },
  async lire(id: string) { return (await lire<{ d: Uint8Array }>('notices', id))?.d; },
  async retirer(id: string) { this.liste = this.liste.filter((g) => g.id !== id); setPref('notices', this.liste); await effacer('notices', [id]); },
  async contenu(r: Recu): Promise<Uint8Array> { try { return new Uint8Array(await (await fetch(Capacitor.convertFileSrc(r.chemin!))).arrayBuffer()); } finally { void natif.jeter().catch(() => {}); } },
  /** Le guide officiel. La vérification du modèle se fait par l'appelant, qui lit le PDF. */
  async telecharger(n: Notice) { return this.contenu(await natif.telecharger({ url: n.url })); },
  /** Recherche dans une fenêtre à part. null : fermée sans rien garder. */
  async chercher(q: string): Promise<{ d: Uint8Array; url?: string } | null> {
    maj.occupeJusque = Date.now() + 15 * 60_000;
    try { const r = await natif.chercher({ q }); return r.chemin ? { d: await this.contenu(r), url: r.url } : null; } finally { maj.occupeJusque = 0; }
  },
};
/** Ce qui distingue le modèle : les mots avec un chiffre, sinon tout. */
export function preuveDe(nom: string): RegExp | undefined {
  const m = nom.split(/\s+/).filter((x) => /\d/.test(x) && x.length > 1).sort((a, b) => b.length - a.length)[0]; if (!m) return;
  return new RegExp(m.replace(/[^a-z0-9+]/gi, '').split('').map((c) => (c === '+' ? '\\+' : c)).join('[ -]?'), 'i');
}
