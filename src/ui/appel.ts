import { appels, aRepondreAppel, PAUSE, repondA, texteAppel, texteReponse, estAppel, type Appele } from '../lib/appel';
import { ETATS_MOI, lireEtat, nomEtat, type Etat } from '../lib/etat';
import { gps } from '../lib/gps';
import { idIntention, numeroAvis } from '../lib/intention';
import { positionsRecues } from '../lib/position';
import { pref, setPref } from '../lib/prefs';
import type { EtatMsg, Radio } from '../lib/radio';
import { refus, signal } from '../lib/signal';
import { signaux } from '../lib/signaux';
import { bluetooth } from '../lib/web';
import { LIVRE, nomFil } from './intentions';
import { Brut, entete, html, ico } from './html';
import { picto } from './menu';

/** L'appel : demander à tout le monde comment ça va. Et le signal secret, qui se cache dans un message ordinaire. */
interface Lien { radio: Radio; avis: (t: string) => void; aller: (h: string) => void; fermer: () => void; confirmer: (e: HTMLElement) => boolean; dessiner: () => void; redessiner: () => void; montrer: () => void; /** Garde mon nouvel état et le dit à ceux qui reçoivent mes nouvelles. */ dire: (e: Etat) => void; ilYA: (t: number) => string; heure: (t: number) => string }
let l: Lien;
export const brancherAppel = (x: Lien) => { l = x; };
const MAX = 8, MIN = 6e4;
const tous = () => appels(l.radio.messages), rate = (e: EtatMsg) => e === 'echec' || e === 'sans-reponse';
const dernier = () => tous().find((a) => !a.fil && Date.now() - a.quand < 864e5);

// ------------------------------------------------------------------ Signal reçu
interface Recu { id: string; fil: string; de: string; temps: number; exercice: boolean }
const recus = () => pref<Recu[]>('signauxRecus', []);
export async function surTexte(m: { id: string; fil: string; de: string; texte: string }) {
  const s = await signal.lire(m.texte); if (!s || recus().some((x) => x.id === m.id)) return;
  setPref('signauxRecus', [...recus(), { id: m.id, fil: m.fil, de: m.de, temps: Date.now(), exercice: s === 'exercice' }].slice(-20));
  navigator.vibrate?.([400, 150, 400, 150, 400]);
  // L'écran verrouillé se lit par-dessus l'épaule : l'avis ne dit pas de quoi il s'agit.
  void signaux.aviser(Date.now() - 1000, `${m.de} : message important`, 'Ouvre Survie quand tu es seul.', numeroAvis(`signal|${m.id}`));
  l.redessiner(); l.montrer();
}
function alerte(x: Recu): Brut {
  const c = l.radio.contacts.find((y) => l.radio.filContact(y) === x.fil), p = c && positionsRecues(l.radio.messages, c), regle = html`<button class="large" data-a="signal-regle" data-v="${x.id}">${x.exercice ? 'Vu' : 'C’est réglé'}</button>`;
  if (x.exercice) return html`<section class="demande"><h2>Exercice : ${x.de} a donné le signal</h2><p>Reçu ${l.ilYA(x.temps)}. En vrai, une alerte s’ouvrirait ici.</p>${regle}</section>`;
  return html`<section class="demande signal"><h2>${x.de} a utilisé votre signal secret</h2><p>Message reçu ${l.ilYA(x.temps)}. Quelqu’un force peut-être ${x.de} à écrire. Ce que dit ce message peut être faux.</p>
    <p><b>N’écris pas que tu as compris. Ne te rends pas sur place.</b></p><a class="bouton rouge large" href="tel:911">Appeler le 911</a>
    ${p ? html`<button class="large" data-a="voir" data-v="${p.pos.lat},${p.pos.lon}">${ico('carte')}Dernière position, reçue ${l.ilYA(p.temps)}</button>` : html`<p class="note">Sa position n’a jamais été reçue.</p>`}
    <a class="bouton large" href="#/messages/${x.fil.startsWith('c:') ? `loin/${encodeURIComponent(x.fil)}` : ''}">Voir le message</a>${regle}</section>`;
}

// ------------------------------------------------------------------ Ce qui attend une réponse
export const clesAttente = () => [...recus().map((x) => `signal|${x.id}`), ...aRepondreAppel(tous()).map((a) => `appel|${a.cle}`)];
export const attente = (): Brut => html`${recus().map(alerte)}${aRepondreAppel(tous()).map((a) => html`<section class="demande"><h2>${a.de} fait l’appel</h2><p>Comment vas-tu? Demandé à ${l.heure(a.quand)}.</p>
  <div class="etas etats">${ETATS_MOI.map((e) => html`<button class="etat-${e.id}" data-a="appel-dire" data-v="${e.id}>${a.cle}">${picto(`etat-${e.id}`)}${e.nom}</button>`)}</div>
  ${gps.fix ? html`<label class="case"><input type="checkbox" id="appel-pos" ${pref('appelPosition', true) ? 'checked' : ''}><span>Joindre ma position, relevée ${l.ilYA(gps.fix.temps)}</span></label>` : ''}</section>`)}`;

// ------------------------------------------------------------------ L'appel
function ligne(g: Appele): Brut {
  const r = g.reponse;
  return html`<li class="appele"><i class="etat-${r?.e ?? 'inconnu'}">${picto(r ? `etat-${r.e}` : 'proches')}</i><span><b>${nomFil(g.fil)}${r ? ` : ${nomEtat(r.e)}` : ''}</b><small class="${!r && rate(g.etat) ? 'alerte' : ''}">${r ? `Dit à ${l.heure(r.dit)}` : g.etat === 'recu-par' ? `Rendu à sa radio à ${l.heure(g.le)}, pas encore de réponse` : `${LIVRE[g.etat]}`}</small></span></li>`;
}
export function vueAppel(nouveau: boolean): Brut {
  const titre = 'L’appel', gens = l.radio.contacts.filter((c) => c.type === 1), a = dernier();
  if (!bluetooth || !gens.length) return html`${entete(titre, true)}<p>Il te faut une radio MeshCore jumelée, et au moins une personne dans ses contacts. Elle doit avoir Survie et sa propre radio.</p><a class="bouton principal" href="#/messages">Aller à Messages</a>`;
  if (a && !nouveau) {
    const ordre = (g: Appele) => (g.reponse ? { aide: 0, blesse: 1, malade: 2, ok: 5 }[g.reponse.e] : rate(g.etat) ? 3 : 4), n = a.gens.filter((g) => g.reponse).length, reste = a.gens.some((g) => !g.reponse);
    return html`${entete(titre, true)}<section class="ici"><p>Fait à ${l.heure(a.quand)}</p><p class="grand">${n} sur ${a.gens.length}</p><p>${n > 1 ? 'ont répondu' : 'a répondu'}</p></section>
      <ul class="liste">${[...a.gens].sort((x, y) => ordre(x) - ordre(y)).map(ligne)}</ul>
      ${reste ? html`<p class="note">Pas de réponse ne veut pas dire en danger : la radio peut être éteinte ou hors de portée, ou le cell dans une poche.</p><button class="principal large" data-a="appel-relancer" data-v="${a.cle}">Redemander à qui n’a pas répondu</button>` : ''}<a class="bouton large" href="#/proches/appel-nouveau">Nouvel appel</a>`;
  }
  const garde = pref<string[] | null>('appelA', null), choisi = (f: string) => (garde ? garde.includes(f) : gens.length <= MAX);
  return html`${entete(titre, true)}<p>Chacun reçoit « Comment vas-tu? » et répond d’un toucher.</p><form id="appel"><fieldset><legend>À qui, ${MAX} personnes au plus</legend>${gens.map((c) => { const f = l.radio.filContact(c); return html`<label class="case"><input type="checkbox" name="a" value="${f}" ${choisi(f) ? 'checked' : ''}><span>${c.nom}</span></label>`; })}</fieldset><button class="principal large">Faire l’appel</button></form>`;
}
export async function saisieAppel(f: HTMLFormElement) {
  const a = new FormData(f).getAll('a') as string[], d = dernier();
  if (!a.length || a.length > MAX) { l.avis(a.length ? `Choisis ${MAX} personnes au plus : le réseau radio est lent et partagé.` : 'Choisis au moins une personne.'); return; }
  if (d && Date.now() - d.quand < PAUSE) { l.avis('Tu viens de faire l’appel. Attends dix minutes : le réseau radio est lent et partagé.'); return; }
  setPref('appelA', a); const t = texteAppel(idIntention()), e = a.map((x) => l.radio.envoyer(x, t));
  l.aller('#/proches/appel'); l.dessiner(); await Promise.all(e);
}
/** Une réponse à mon appel, ou l'appel d'un autre, vient d'arriver. */
export function surAppel(fil: string, de: string, texte: string) {
  const id = repondA(texte), e = id && lireEtat(texte, Date.now());
  if (estAppel(texte)) { navigator.vibrate?.([200, 100, 200]); void signaux.aviser(Date.now() - 1000, `${de} fait l’appel`, 'Comment vas-tu? Ouvre Survie pour répondre en un toucher.', numeroAvis(`appel|${fil}`)); }
  else if (e && tous().some((a) => !a.fil && a.id === id)) { l.avis(`${de} : ${nomEtat(e.e)}`); if (e.e === 'ok') void signaux.aviser(Date.now() - 1000, `${de} : OK`, 'En réponse à ton appel.', numeroAvis(`appel|${fil}`)); }
}

// ------------------------------------------------------------------ Régler le signal
export const vueSignal = (): Brut => html`${entete('Signal secret', true)}<p>Pour dire « on me force à écrire » sans que ça paraisse. Choisissez <b>deux mots rares</b>, les mêmes sur chaque cell de la famille.</p>
  <p>Glisse les deux dans un message normal : « As-tu rangé le <b>trombone</b> avec la <b>cannelle</b>? » Ceux qui le reçoivent sont avertis. Sur ton cell, rien ne change.</p>
  <form id="signal" autocomplete="off"><div class="deux"><label>Premier mot<input name="m1" required maxlength="20" autocapitalize="off" autocomplete="off" spellcheck="false"></label><label>Deuxième mot<input name="m2" required maxlength="20" autocapitalize="off" autocomplete="off" spellcheck="false"></label></div><button class="principal large">Garder ces mots</button></form>
  <p class="note">Retiens-les : l’app ne les montre jamais, et ne dit pas non plus si des mots sont réglés. Dites-les-vous de vive voix, jamais par message.</p>
  <h2>S’exercer</h2><form id="signal-essai" autocomplete="off"><label>Écris un message, il ne part pas<input name="t" required maxlength="130" autocomplete="off" spellcheck="false"></label><button class="large">Vérifier</button></form>
  <p class="note">Pour un essai entre deux cells, envoie un vrai message qui commence par « Exercice ». L’autre cell dira que le signal marche, sans donner l’alerte.</p>
  <p class="note">Par MeshCore seulement, aussi depuis l’app MeshCore officielle. Si le message ne se rend pas, personne n’est averti.</p>
  <button class="discret" data-a="signal-effacer">Oublier les mots de ce cell</button>`;
export async function saisieSignal(f: HTMLFormElement) {
  const d = new FormData(f);
  if (f.id === 'signal-essai') { l.avis((await signal.lire(String(d.get('t')))) ? 'Ce message donnerait le signal.' : 'Ce message ne donnerait pas le signal.'); return; }
  const a = String(d.get('m1')), b = String(d.get('m2')), non = refus(a, b, l.radio.messages.map((m) => m.texte)); if (non) { l.avis(non); return; }
  await signal.regler(a, b); f.reset(); l.avis('C’est gardé. Fais la même chose sur les autres cells.');
}
export const ACTIONS_APPEL: Record<string, (v: string, e: HTMLElement) => void | Promise<void>> = {
  'appel-dire': async (x) => {
    const [e, cle] = x.split('>') as [Etat, string], a = tous().find((y) => y.cle === cle); if (!a) return;
    const c = document.querySelector<HTMLInputElement>('#appel-pos'), joindre = !!c?.checked; if (c) setPref('appelPosition', joindre);
    l.fermer(); l.avis(`${nomEtat(e)} : je le dis à ${a.de}.`); l.dire(e);
    const m = await l.radio.envoyer(a.fil, texteReponse(a.id, e, joindre && gps.fix ? { pos: gps.fix, temps: gps.fix.temps } : null)); l.redessiner();
    if (rate(m.etat)) l.avis(`Pas rendu à ${a.de}. Le message est dans Contact : touche « Renvoyer ».`);
  },
  'appel-relancer': async (cle) => {
    const a = tous().find((y) => y.cle === cle), g = a?.gens.filter((x) => !x.reponse) ?? [], pret = g.filter((x) => rate(x.etat) || Date.now() - x.le > PAUSE);
    if (!pret.length) { l.avis(`Laisse-leur le temps. Tu pourras redemander à ${l.heure(Math.min(...g.map((x) => x.le)) + PAUSE + MIN)}.`); return; }
    l.avis('Je redemande.'); for (const x of pret) await l.radio.renvoyer(x.msg);
  },
  'signal-regle': (id, e) => { const x = recus().find((y) => y.id === id); if (x && !x.exercice && !l.confirmer(e)) return; delete e.dataset.sur; setPref('signauxRecus', recus().filter((y) => y.id !== id)); l.fermer(); l.redessiner(); },
  'signal-effacer': (_, e) => { if (!l.confirmer(e)) return; signal.effacer(); l.avis('Oublié.'); },
};
document.addEventListener('change', (e) => { const c = e.target as HTMLInputElement; if (c.id === 'appel-pos') setPref('appelPosition', c.checked); });
