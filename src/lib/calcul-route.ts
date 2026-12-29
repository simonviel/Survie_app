import type { Pos } from './geo';
import type { Blocage, Resultat, Style } from './itineraire';

let ouvrier: Worker | null = null, pret: Promise<void> | null = null, n = 0;
const attentes = new Map<number, { ok: (v: never) => void; ko: (e: Error) => void }>();
const demander = <T>(m: Record<string, unknown>, t: Transferable[] = []) => new Promise<T>((ok, ko) => { const id = ++n; attentes.set(id, { ok: ok as never, ko }); ouvrier!.postMessage({ ...m, id }, t); });
/** Lit les routes gardées dans l'app, une seule fois. */
export function ouvrirRoutes(): Promise<void> {
  pret ??= (async () => {
    const r = await fetch('routes-qc.bin');
    if (!r.ok) throw new Error('Les routes ne sont pas sur ce téléphone.');
    const octets = await r.arrayBuffer();
    ouvrier = new Worker(new URL('./itineraire-worker.ts', import.meta.url), { type: 'module' });
    ouvrier.onmessage = (e: MessageEvent<{ id: number; r: never; erreur?: string }>) => { const a = attentes.get(e.data.id); attentes.delete(e.data.id); if (e.data.erreur) a?.ko(new Error(e.data.erreur)); else a?.ok(e.data.r); };
    ouvrier.onerror = () => { for (const a of attentes.values()) a.ko(new Error('Le calcul s’est arrêté.')); attentes.clear(); ouvrier?.terminate(); pret = null; };
    await demander<void>({ quoi: 'ouvrir', octets }, [octets]);
  })().catch((e) => { pret = null; throw e; });
  return pret;
}
export async function calculer(o: { de: Pos; a: Pos; style: Style; blocages: Blocage[]; nombre: number; cap?: number | null }): Promise<Resultat> { await ouvrirRoutes(); return demander<Resultat>({ quoi: 'trajets', cap: null, ...o }); }
export async function route(p: Pos, rayon: number): Promise<(Pos & { nom: string }) | null> { await ouvrirRoutes(); return demander({ quoi: 'proche', p, rayon }); }

/** [nom, latitude, longitude, MRC ou ville, rang] */
export type Lieu = [string, number, number, string, number];
let lieux: Promise<Lieu[]> | null = null;
export const lireLieux = () => (lieux ??= fetch('lieux-qc.json').then((r) => r.json() as Promise<Lieu[]>).catch((e) => { lieux = null; throw e; }));
