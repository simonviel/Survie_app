/** Comprend le texte lu sur un tableau de valeur nutritive canadien (français, anglais ou les deux). */
export interface Lecture { kcal?: number; pour?: number; unite?: 'g' | 'ml'; /** Les gras, glucides et protéines donnent à peu près les mêmes calories. */ sur: boolean }

const nombre = (s: string) => Number(s.replace(/[oO]/g, '0').replace(/[lI|]/g, '1').replace(',', '.'));
const N = '(\\d[\\dOolI|]{0,3}(?:[.,]\\d)?|[oO](?= ?g))';
/** Le g est souvent lu comme un 9 ou un q : « 209 » vaut 20 g quand aucune unité ne suit. */
const grammes = (t: string, mot: RegExp) => {
  for (const l of t.split('\n')) {
    const m = l.match(new RegExp(`(?:${mot.source})[^\\d]{0,28}?${N}\\s*(g|q|9|mg)?(?![\\d])`, 'i'));
    if (!m) continue;
    let v = m[1]; if (!m[2] && v.length > 1 && v.endsWith('9')) v = v.slice(0, -1);
    const n = nombre(v); if (Number.isFinite(n)) return n;
  }
};

export function lireTexte(brut: string): Lecture {
  const t = brut.replace(/[’‘`]/g, "'").replace(/[ \t]+/g, ' '), lignes = t.split('\n');
  const vote = (l: string[]) => { const c = new Map<string, number>(); l.forEach((x) => c.set(x, (c.get(x) ?? 0) + 1)); return [...c].sort((a, b) => b[1] - a[1])[0]?.[0]; };
  // Calories : le nombre qui suit le dernier « Calories » de la ligne, ou seul au début de la suivante.
  const cals: number[] = [];
  let iCal = -1;
  lignes.forEach((l, i) => {
    const m = l.match(new RegExp(`(?:.*[CG(])?a[l1Iit|][o0ae]r[il1][ec]s?\\D{0,14}${N}(?!\\d)`, 'i'))
      // Lecture en morceaux : le nombre peut être seul sur la ligne d'après.
      ?? (/(?:^|\W)[CG]a[l1Iit|][o0ae]r[il1][ec]s?\W*$/i.test(l) ? (lignes.slice(i + 1).find((x) => x.trim()) ?? '').match(/^\s*(\d{1,4})\s*$/) : null);
    if (m && Number.isInteger(nombre(m[1])) && nombre(m[1]) <= 1500) { cals.push(nombre(m[1])); if (iCal < 0) iCal = i; }
  });
  const gras = grammes(t, /\bfat\b|lipides?/), glucides = grammes(t, /carbohydrates?(?:\s*\/\s*glucides)?|glucides/), prot = grammes(t, /prot[eé]i?ne?s?(?:\s*\/\s*prot\S+)?|protein/);
  const calcul = gras !== undefined && glucides !== undefined && prot !== undefined ? 9 * gras + 4 * glucides + 4 * prot : undefined;
  const proche = (k: number) => calcul !== undefined && Math.abs(k - calcul) <= Math.max(15, 0.15 * k);
  // Au Canada, les calories sont arrondies à 5 ou à 10 : un autre nombre est une erreur de lecture.
  const kcal = cals.find(proche) ?? cals.find((k) => k >= 5 && k % (k > 50 ? 10 : 5) === 0);
  // Portion : « (30 g) », « 125 mL » ou « Per 100 g », avant les calories.
  const tete = (iCal > 0 ? lignes.slice(0, iCal + 1) : lignes).join('\n'), p: string[] = [];
  for (const m of tete.matchAll(new RegExp(`[(\\[{]\\s*${N}\\s*(g|q|9|m[lLiI1|b])?\\s*[)\\]}]`, 'gm'))) {
    let v = m[1]; const ml = /^m/.test(m[2] ?? ''); if (!m[2]) { if (v.length > 1 && v.endsWith('9')) v = v.slice(0, -1); else continue; }
    if (nombre(v) > 0) p.push(`${nombre(v)} ${ml ? 'ml' : 'g'}`);
  }
  if (!p.length) for (const m of tete.matchAll(new RegExp(`(?:per|par|pour)\\b[^\\n]{0,40}?${N}\\s*(g|m[lL])\\b`, 'gi'))) if (nombre(m[1]) > 0) p.push(`${nombre(m[1])} ${/^m/i.test(m[2]) ? 'ml' : 'g'}`);
  const [q, u] = vote(p)?.split(' ') ?? [];
  return { kcal, pour: q ? Number(q) : undefined, unite: u as Lecture['unite'], sur: kcal !== undefined && proche(kcal) };
}

/** Réunit plusieurs lectures de la même photo : une valeur confirmée par les nutriments passe avant tout, sinon la plus fréquente. */
export function reunir(l: Lecture[]): Lecture {
  const plus = <T,>(v: T[]) => [...new Set(v)].map((x) => [x, v.filter((y) => y === x).length] as const).sort((a, b) => b[1] - a[1])[0]?.[0];
  const surs = l.filter((x) => x.sur), kcal = plus((surs.length ? surs : l).flatMap((x) => (x.kcal === undefined ? [] : [x.kcal])));
  const p = plus(l.flatMap((x) => (x.pour ? [`${x.pour} ${x.unite}`] : [])))?.split(' ');
  return { kcal, pour: p ? Number(p[0]) : undefined, unite: p?.[1] as Lecture['unite'], sur: surs.length > 0 };
}
