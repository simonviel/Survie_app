import qrcode from 'qrcode-generator';

/**
 * Passe des octets d'un écran à une caméra, sans réseau : une suite de codes QR qui tourne en boucle.
 * Chaque image porte son numéro. La caméra peut en manquer : elle la reprend au tour suivant.
 */
const TETE = 7, PAR_IMAGE = 400;
/** Au-delà, tenir le cell devant l'autre devient trop long : le fichier est mieux. */
export const MAX_IMAGES = 120;

export function decouper(d: Uint8Array, id = crypto.getRandomValues(new Uint8Array(2))): Uint8Array[] {
  const n = Math.max(1, Math.ceil(d.length / PAR_IMAGE)), taille = Math.ceil(d.length / n);
  if (n > MAX_IMAGES) throw new Error('Il y a trop de choses pour un code QR. Envoie plutôt le fichier.');
  return Array.from({ length: n }, (_, i) => { const m = d.subarray(i * taille, (i + 1) * taille), o = new Uint8Array(TETE + m.length); o.set([0x53, 0x56, 1, id[0], id[1], i, n]); o.set(m, TETE); return o; });
}
export class Assembleur {
  private id = -1; private recu: (Uint8Array | undefined)[] = [];
  get total() { return this.recu.length; }
  get lus() { return this.recu.filter(Boolean).length; }
  /** Rend tout le contenu quand la dernière image manquante arrive. */
  ajouter(o: Uint8Array): Uint8Array | null {
    if (o.length < TETE || o[0] !== 0x53 || o[1] !== 0x56 || o[2] !== 1) return null;
    const id = o[3] * 256 + o[4], i = o[5], n = o[6];
    if (!n || n > MAX_IMAGES || i >= n) return null;
    if (id !== this.id || n !== this.recu.length) { this.id = id; this.recu = Array.from({ length: n }); }
    if (this.recu[i]) return null;
    this.recu[i] = o.slice(TETE);
    if (this.lus < n) return null;
    const l = this.recu as Uint8Array[], tout = new Uint8Array(l.reduce((s, x) => s + x.length, 0)); let p = 0;
    for (const x of l) { tout.set(x, p); p += x.length; }
    return tout;
  }
}

/** Les carrés d'un code, ligne par ligne. */
export function carres(o: Uint8Array): boolean[][] {
  qrcode.stringToBytes = (s: string) => Array.from(s, (c) => c.charCodeAt(0));
  const q = qrcode(0, 'L'); q.addData(String.fromCharCode(...o), 'Byte'); q.make();
  const n = q.getModuleCount();
  return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => q.isDark(y, x)));
}
export function tracer(c: HTMLCanvasElement, l: boolean[][]) {
  const e = 6, m = 4, t = (l.length + 2 * m) * e, g = c.getContext('2d')!;
  if (c.width !== t) c.width = c.height = t;
  g.fillStyle = '#fff'; g.fillRect(0, 0, t, t); g.fillStyle = '#000';
  l.forEach((r, y) => r.forEach((x, i) => { if (x) g.fillRect((i + m) * e, (y + m) * e, e, e); }));
}

/** La caméra arrière, lue une dizaine de fois par seconde jusqu'à l'arrêt. */
export async function viser(recu: (o: Uint8Array) => void): Promise<{ video: HTMLVideoElement; arreter: () => void }> {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('Ce téléphone ne laisse pas l’app utiliser l’appareil photo. Passe par le fichier.');
  let flux: MediaStream;
  try { flux = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } } }); }
  catch (e) { throw new Error((e as Error).name === 'NotAllowedError' ? 'Il faut permettre l’appareil photo à Survie, dans les réglages du téléphone.' : 'L’appareil photo ne s’ouvre pas. Ferme les autres apps qui s’en servent, ou passe par le fichier.'); }
  const mod = await import('jsqr'), lire = ((mod.default as unknown as { default?: typeof mod.default }).default ?? mod.default);
  const video = document.createElement('video'), c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })!;
  video.muted = true; video.playsInline = true; video.setAttribute('playsinline', ''); video.srcObject = flux; void video.play().catch(() => {});
  c.width = c.height = 640;
  let fini = false;
  const tour = () => {
    if (fini) return;
    const w = video.videoWidth, h = video.videoHeight, s = Math.min(w, h);
    if (s) {
      g.drawImage(video, (w - s) / 2, (h - s) / 2, s, s, 0, 0, 640, 640);
      const r = lire(g.getImageData(0, 0, 640, 640).data, 640, 640, { inversionAttempts: 'dontInvert' });
      if (r) recu(Uint8Array.from(r.binaryData));
    }
    setTimeout(tour, 60);
  };
  tour();
  return { video, arreter: () => { fini = true; flux.getTracks().forEach((t) => t.stop()); video.srcObject = null; } };
}
