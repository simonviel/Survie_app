import { Capacitor, registerPlugin } from '@capacitor/core';

/** Lampe, sifflet et avis de demi-tour (OutilsPlugin.kt). Sans lampe, c'est l'écran qui clignote. */
const natif = registerPlugin<{ lampe(o: { mode: 'non' | 'fixe' | 'sos' }): Promise<{ oui: boolean }>; avis(o: { quand: number; titre: string; texte: string; id: number; alarme?: boolean }): Promise<void> }>('Outils');
const surCell = Capacitor.isNativePlatform();

/** SOS en morse : allumé, éteint, en unités de 200 ms. */
export const SOS = [1, 1, 1, 1, 1, 3, 3, 1, 3, 1, 3, 3, 1, 1, 1, 1, 1, 7];
const UNITE = 200;

export const signaux = {
  lampe: 'non' as 'non' | 'fixe' | 'sos',
  /** L'écran remplace la lampe. */ ecran: false,
  siffle: false,
  tEcran: undefined as ReturnType<typeof setTimeout> | undefined, tSifflet: undefined as ReturnType<typeof setTimeout> | undefined, son: null as AudioContext | null,

  async allumer(mode: 'non' | 'fixe' | 'sos') {
    clearTimeout(this.tEcran); document.getElementById('flash')?.remove();
    this.lampe = mode; this.ecran = false;
    if (surCell && (await natif.lampe({ mode }).catch(() => ({ oui: false }))).oui) return;
    if (mode === 'non' || this.lampe !== mode) return;
    this.ecran = true;
    const f = document.createElement('button'); f.id = 'flash'; f.setAttribute('aria-label', 'Éteindre'); f.textContent = 'Touche pour éteindre'; f.dataset.a = 'lampe'; f.dataset.v = mode;
    document.body.append(f);
    if (mode === 'fixe') return;
    let i = 0;
    const tour = () => { f.classList.toggle('noir', i % 2 === 1); this.tEcran = setTimeout(tour, SOS[i] * UNITE); i = (i + 1) % SOS.length; };
    tour();
  },
  /** Trois coups d'une seconde, une pause, et on recommence. Une fréquence aiguë que l'oreille repère bien. */
  siffler(oui: boolean) {
    clearTimeout(this.tSifflet); void this.son?.close(); this.son = null; this.siffle = oui;
    if (!oui) return;
    const session = (navigator as { audioSession?: { type: string } }).audioSession; if (session) session.type = 'playback';
    const c = (this.son = new AudioContext());
    const serie = () => {
      for (let i = 0; i < 3; i++) {
        const t = c.currentTime + 0.05 + i * 1.6, o = c.createOscillator(), v = c.createOscillator(), gv = c.createGain(), g = c.createGain();
        o.type = 'square'; o.frequency.value = 3100; v.frequency.value = 28; gv.gain.value = 180; v.connect(gv).connect(o.frequency);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.02); g.gain.setValueAtTime(1, t + 0.95); g.gain.linearRampToValueAtTime(0, t + 1);
        o.connect(g).connect(c.destination); for (const x of [o, v]) { x.start(t); x.stop(t + 1.05); }
      }
      this.tSifflet = setTimeout(serie, 12_000);
    };
    serie();
  },
  arreter() { if (this.lampe !== 'non') void this.allumer('non'); if (this.siffle) this.siffler(false); },
  /** 0 retire l'avis. Android peut le donner quelques minutes en retard, écran éteint. */
  aviser: (quand: number, titre = '', texte = '', /** 6 : demi-tour. 7 : rendez-vous radio. */ id = 6, /** Sonne comme un réveille-matin, même en silencieux : une détresse reçue. */ alarme = false) => (surCell ? natif.avis({ quand, titre, texte, id, alarme }) : Promise.resolve()),
  avisPossible: surCell,
};
