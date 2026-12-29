/** Eau d'un toit : 1 mm sur 1 m² donne 1 L. Le premier millimètre lave le toit, et environ 20 % se perd en éclaboussures et dans les gouttières. */
export const RINCAGE_MM = 1, RENDEMENT = 0.8;
export interface Pluie { m2: number; mm: number; /** Contenants, en litres. Absent : assez pour tout. */ place?: number }
export function eauDePluie({ m2, mm, place }: Pluie) {
  const tombe = Math.max(0, mm - RINCAGE_MM) * m2 * RENDEMENT, garde = Math.min(tombe, place || tombe);
  return { rincage: Math.round(Math.min(mm, RINCAGE_MM) * m2), tombe: Math.round(tombe), garde: Math.round(garde), perdu: Math.round(tombe - garde) };
}
