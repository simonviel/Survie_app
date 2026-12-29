import { ecrire, effacer, tout } from './db';
export type Genre = 'maison' | 'ralliement' | 'eau' | 'cache' | 'danger' | 'autre';
export const GENRES: Record<Genre, string> = { maison: 'Maison', ralliement: 'Point de ralliement', eau: 'Eau', cache: 'Réserve', danger: 'Danger', autre: 'Autre' };
export interface Point { id: string; nom: string; genre: Genre; lat: number; lon: number; temps: number }
export let points: Point[] = [];
/** Prévenu après chaque lecture, donc après chaque changement. */
export const surPoints = { f: () => {} };
export async function chargerPoints() { points = (await tout<Point>('points')).sort((a, b) => a.temps - b.temps); surPoints.f(); }
export async function garderPoint(p: Point) { await ecrire('points', p); await chargerPoints(); }
export async function effacerPoint(id: string) { await effacer('points', [id]); await chargerPoints(); }
