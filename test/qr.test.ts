import { describe, expect, it } from 'vitest';
import jsQR from 'jsqr';
import { Assembleur, carres, decouper } from '../src/lib/qr';
import { deQr, versQr, type Paquet } from '../src/lib/partage';

const lireQr = ((jsQR as unknown as { default?: typeof jsQR }).default ?? jsQR);
const image = (l: boolean[][], e = 4) => { const t = (l.length + 8) * e, d = new Uint8ClampedArray(t * t * 4).fill(255); for (let y = 0; y < t; y++) for (let x = 0; x < t; x++) if (l[Math.floor(y / e) - 4]?.[Math.floor(x / e) - 4]) d.fill(0, (y * t + x) * 4, (y * t + x) * 4 + 3); return lireQr(d, t, t)!; };
const p: Paquet = { v: 1, de: 'Alex', temps: 5, foyer: true, t: {}, x: {}, zones: [], etat: { points: [], articles: Array.from({ length: 60 }, (_, i) => ({ id: crypto.randomUUID(), type: 'nourriture', nom: `Riz é ${i}`, qte: i })), contenants: [], personnes: [] } };

describe('partage par code QR', () => {
  it('passe de l’écran à la caméra, dans le désordre et avec des images manquées', async () => {
    const o = await versQr(p, 'ABCD-EFGH-JKMN'), l = decouper(o), a = new Assembleur();
    expect(l.length).toBeGreaterThan(2);
    let r: Uint8Array | null = null;
    for (const [i, m] of [...l.entries()].reverse()) if (i !== 1) r = a.ajouter(Uint8Array.from(image(carres(m)).binaryData));
    expect(r).toBeNull(); expect(a.lus).toBe(l.length - 1);
    expect(a.ajouter(l[0])).toBeNull();
    const d = await deQr(a.ajouter(Uint8Array.from(image(carres(l[1])).binaryData))!);
    expect(d.code).toBe('ABCDEFGHJKMN'); expect(d.p.etat.articles).toEqual(p.etat.articles);
  });
  it('ignore les autres codes et ne mélange pas deux envois', () => {
    const a = new Assembleur(), d = new Uint8Array(900).fill(7);
    expect(a.ajouter(new TextEncoder().encode('https://exemple.ca'))).toBeNull(); expect(a.total).toBe(0);
    const un = decouper(d, new Uint8Array([1, 1])), deux = decouper(d.map(() => 9), new Uint8Array([2, 2]));
    a.ajouter(un[0]); a.ajouter(un[1]); a.ajouter(deux[0]); expect(a.lus).toBe(1); a.ajouter(deux[1]);
    expect(a.ajouter(deux[2])).toEqual(new Uint8Array(900).fill(9));
  });
  it('refuse un contenu abîmé et un envoi trop gros', async () => {
    const o = await versQr(p, ''); o[200] ^= 255;
    await expect(deQr(o)).rejects.toThrow('Lecture incomplète');
    expect(() => decouper(new Uint8Array(60000))).toThrow('fichier');
  });
});
