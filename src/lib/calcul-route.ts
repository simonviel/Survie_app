import type { Pos } from './geo';
import type { Blocage, Mode, Resultat, Style } from './itineraire';

let ouvrier: Worker | null = null, n = 0;
/** Fichiers lus : l'auto a le sien, la marche et le vélo partagent l'autre. */
let prets: Partial<Record<string, Promise<void>>> = {};
const attentes = new Map<number, { ok: (v: never) => void; ko: (e: Error) => void }>();
const demander = <T>(m: Record<string, unknown>, t: Transferable[] = []) => new Promise<T>((ok, ko) => { const id = ++n; attentes.set(id, { ok: ok as never, ko }); ouvrier!.postMessage({ ...m, id }, t); });
/** Lit les routes gardées dans l'app, une seule fois. */
export function ouvrirRoutes(mode: Mode): Promise<void> {
  const f = mode === 'auto' ? 'routes-qc.bin' : 'sentiers-qc.bin';
  return (prets[f] ??= (async () => {
    const r = await fetch(f);
    if (!r.ok) throw new Error('Les routes ne sont pas sur ce téléphone.');
    const octets = await r.arrayBuffer();
    if (!ouvrier) ecouter(ouvrier = new Worker(new URL('./itineraire-worker.ts', import.meta.url), { type: 'module' }));
    await demander<void>({ quoi: 'ouvrir', octets, mode }, [octets]);
  })().catch((e) => { delete prets[f]; throw e; }));
}
function ecouter(o: Worker) {
  o.onmessage = (e: MessageEvent<{ id: number; r: never; erreur?: string }>) => { const a = attentes.get(e.data.id); attentes.delete(e.data.id); if (e.data.erreur) a?.ko(new Error(e.data.erreur)); else a?.ok(e.data.r); };
  o.onerror = () => { for (const a of attentes.values()) a.ko(new Error('Le calcul s’est arrêté.')); attentes.clear(); o.terminate(); ouvrier = null; prets = {}; };
}
export async function calculer(o: { mode: Mode; de: Pos; a: Pos; style: Style; blocages: Blocage[]; nombre: number; cap?: number | null }): Promise<Resultat> { await ouvrirRoutes(o.mode); return demander<Resultat>({ quoi: 'trajets', cap: null, ...o }); }
export async function route(p: Pos, rayon: number, mode: Mode): Promise<(Pos & { nom: string }) | null> { await ouvrirRoutes(mode); return demander({ quoi: 'proche', mode, p, rayon }); }

/** [nom, latitude, longitude, MRC ou ville, rang] */
export type Lieu = [string, number, number, string, number];
let lieux: Promise<Lieu[]> | null = null;
export const lireLieux = () => (lieux ??= fetch('lieux-qc.json').then((r) => r.json() as Promise<Lieu[]>).catch((e) => { lieux = null; throw e; }));
