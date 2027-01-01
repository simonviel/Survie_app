import { Capacitor, registerPlugin } from '@capacitor/core';
import type { Pos } from './geo';
import { noterFix } from './gps';

/** Garde l'app éveillée tant qu'une raison l'exige (Veille.kt) : une alerte à renvoyer, les relais à noter, ou rester à l'écoute de la radio. */
export type Raison = 'sos' | 'plan' | 'relais' | 'ecoute';
type Releve = Pos & { precision: number; temps: number };
const natif = registerPlugin<{ demarrer(o: { texte: string; reveil: boolean; gps: boolean }): Promise<void>; arreter(): Promise<void>; addListener(e: 'tic', f: (p: Partial<Releve>) => void): Promise<unknown> }>('Veille');
const surCell = Capacitor.isNativePlatform();
const raisons = new Map<Raison, string>(), ORDRE: Raison[] = ['sos', 'plan', 'relais', 'ecoute'];
let posee = '';
async function accorder() {
  const r = ORDRE.find((x) => raisons.has(x)), o = { texte: r ? raisons.get(r)! : '', reveil: ORDRE.slice(0, 3).some((x) => raisons.has(x)), gps: raisons.has('relais') || raisons.has('sos') }, n = r ? JSON.stringify(o) : '';
  if (n === posee) return;
  posee = n;
  if (surCell) await (r ? natif.demarrer(o) : natif.arreter()).catch(() => { posee = ''; });
}
export const veille = {
  tenir(r: Raison, texte: string | null) { if (texte) raisons.set(r, texte); else raisons.delete(r); return accorder(); },
  tient: (r: Raison) => raisons.has(r),
  /** Chaque minute, écran éteint compris sur Android. */
  async init(tic: () => void) {
    if (surCell) await natif.addListener('tic', (p) => { if (p.lat !== undefined) noterFix(p as Releve); tic(); });
    else setInterval(() => { if (raisons.size) tic(); }, 60_000);
  },
};
