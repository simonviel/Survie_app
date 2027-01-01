import { alertes, aRenvoyer, aRepondreAlerte, confirmee, enCours, MAUX, texteFin, textePlan, texteRep, texteSos, type Alerte, type LuAlerte, type Rep } from '../lib/alerte';
import { texteAppel } from '../lib/appel';
import { cap, direction, distance, fmtDistance, fmtPos, type Pos } from '../lib/geo';
import { demarrerGps, gps } from '../lib/gps';
import { idIntention, numeroAvis } from '../lib/intention';
import { plan, RDV } from '../lib/plan';
import { MAX_GENS, positionsRecues } from '../lib/position';
import { pref, setPref } from '../lib/prefs';
import type { EtatMsg, Radio } from '../lib/radio';
import { rappel } from '../lib/rappel';
import { doitDemander, force, relais } from '../lib/relais';
import { signaux } from '../lib/signaux';
import { avis as avisSilence, bilan, dernierSigne, type Attente } from '../lib/silence';
import { veille } from '../lib/veille';
import { bluetooth, surWeb } from '../lib/web';
import { LIVRE } from './intentions';
import { Brut, entete, html, ico } from './html';
import { grille, picto } from './menu';
import type { Picto } from '../content/pictos';

/** « On part au point 2 », la détresse, l'attente d'un signe et les relais notés en roulant. */
interface Lien { radio: Radio; avis: (t: string) => void; aller: (h: string) => void; feuille: (c: Brut) => void; fermer: () => void; confirmer: (e: HTMLElement) => boolean; dessiner: () => void; redessiner: () => void; montrer: () => void; itineraire: (p: Pos, nom?: string) => Brut; relever: () => Promise<{ pos: Pos; temps: number }>; ilYA: (t: number) => string; heure: (t: number) => string }
let l: Lien;
const H = 36e5;
const toutes = () => alertes(l.radio.messages);
const rate = (e: EtatMsg) => e === 'echec' || e === 'sans-reponse';
/** Les gens de ma radio. Hors de portée d'elle, la dernière liste connue : une alerte en cours doit rester lisible. */
interface Personne { f: string; nom: string; cle: string }
const gens = (): Personne[] => (l.radio.contacts.length ? l.radio.contacts.filter((c) => c.type === 1).map((c) => ({ f: l.radio.filContact(c), nom: c.nom, cle: c.cle })) : pref<Personne[]>('personnesRadio', []));
const garderGens = () => { if (!l.radio.contacts.length) return; const g = gens(); if (JSON.stringify(g) !== JSON.stringify(pref('personnesRadio', []))) setPref('personnesRadio', g); };
const nomFil = (f: string) => gens().find((c) => c.f === f)?.nom ?? 'Contact retiré';
const derniere = (f: string) => { const c = l.radio.contacts.find((x) => l.radio.filContact(x) === f), g = gens().find((x) => x.f === f); return c || g ? positionsRecues(l.radio.messages, c ?? { cle: g!.cle, nom: g!.nom, type: 1, pos: null, vu: 0, brut: new Uint8Array() }) : null; };
const mienne = (s: Alerte['sorte']) => toutes().find((a) => !a.fil && a.sorte === s && enCours(a));
const ou = (p: Pos) => (gps.fix ? `${fmtDistance(distance(gps.fix, p))} au ${direction(cap(gps.fix, p))}` : fmtPos(p));
const maj1 = (t: string) => t[0].toUpperCase() + t.slice(1);
const nomPoint = (a: Pick<Alerte, 'n' | 'quoi'>) => a.quoi || RDV[a.n - 1] || '';
const DIT: Record<Rep, string> = { vais: 'y va', pas: 'ne peut pas y aller', la: 'est au point', arrive: 'arrive', 911: 'appelle le 911', vu: 'a vu ton message' };
const TU: Record<Rep, string> = { vais: 'Tu as dit que tu y vas', pas: 'Tu as dit que tu ne peux pas', la: 'Tu as dit que tu y es', arrive: 'Tu as dit que tu arrives', 911: 'Tu as dit que tu appelles le 911', vu: 'Tu as dit que tu l’as vu' };
const sansRadio = (titre: string) => html`${entete(titre, true)}<p>Il te faut une radio MeshCore jumelée, et au moins une personne dans ses contacts. Elle doit avoir sa propre radio, et Survie pour répondre d’un toucher.</p><a class="bouton principal" href="#/messages">Aller à Messages</a>`;
const pret = () => bluetooth && !!l.radio.appareil && gens().length > 0;

// ------------------------------------------------------------------ À qui
const aQui = (): string[] => { const g = gens().map((c) => c.f), p = pref<string[] | null>('alerteA', null)?.filter((f) => g.includes(f)); return p?.length ? p : g.slice(0, MAX_GENS); };
const cases = () => html`<fieldset><legend>À qui, ${MAX_GENS} personnes au plus</legend>${gens().map((c) => { const f = c.f; return html`<label class="case"><input type="checkbox" name="a" value="${f}" ${aQui().includes(f) ? 'checked' : ''}><span>${c.nom}</span></label>`; })}</fieldset>`;

// ------------------------------------------------------------------ Envoyer et répéter
let occupe = false;
/** Chaque minute, et dès que quelque chose change : renvoie ce qui n'a pas de réponse, et garde l'app éveillée juste le temps qu'il faut. */
export async function tourAlertes() {
  const miennes = toutes().filter((a) => !a.fil && enCours(a)), sos = miennes.find((a) => a.sorte === 'sos' && !confirmee(a)), part = miennes.find((a) => a.sorte === 'plan' && Date.now() - a.debut < 2 * H && a.envois.some((e) => !e.reponse));
  void veille.tenir('sos', sos ? 'Ta détresse est renvoyée jusqu’à ce que quelqu’un réponde.' : null);
  void veille.tenir('plan', part ? `« On part au point ${part.n} » est renvoyé à qui n’a pas répondu.` : null);
  if (occupe) return;
  occupe = true;
  try {
    for (const a of [sos, part]) {
      const f = a ? aRenvoyer(a) : []; if (!a || !f.length) continue;
      if (l.radio.statut === 'absent') void l.radio.connecter();
      let t = textePlan(a);
      if (a.sorte === 'sos') { const p = await position(); t = texteSos({ ...a, ...(p && p.releve > a.releve ? p : {}) }); }
      // Relu après l'attente du GPS : quelqu'un a pu répondre, ou la personne dire que c'est fini.
      const b = toutes().find((x) => x.cle === a.cle), encore = b ? aRenvoyer(b) : [];
      await Promise.all((b?.envois ?? []).filter((e) => encore.includes(e.fil)).map((e) => l.radio.reecrire(e.msg, t)));
    }
  } finally { occupe = false; }
}
/** Une détresse n'attend pas le GPS : vingt secondes, puis elle part avec la dernière position connue et son heure. */
async function position(): Promise<{ pos: Pos; releve: number } | null> {
  const de = () => (gps.fix && Date.now() - gps.fix.temps < 6 * H ? { pos: { lat: gps.fix.lat, lon: gps.fix.lon }, releve: gps.fix.temps } : null);
  if (gps.fix && Date.now() - gps.fix.temps < 90_000) return de();
  const r = await Promise.race([l.relever().catch(() => null), new Promise<null>((f) => setTimeout(() => f(null), 20_000))]);
  return r ? { pos: r.pos, releve: r.temps } : de();
}
async function lancer(a: Pick<Alerte, 'sorte' | 'quoi' | 'n' | 'pos' | 'releve'>, fils: string[]) {
  setPref('alerteA', fils);
  const x = { ...a, id: idIntention() }, t = a.sorte === 'plan' ? textePlan(x) : texteSos(x);
  const e = fils.map((f) => l.radio.envoyer(f, t));
  void rappel.permettre();
  l.fermer(); l.aller(a.sorte === 'plan' ? '#/proches/partir' : '#/proches/detresse'); l.dessiner();
  void tourAlertes();
  await Promise.all(e);
  // Partie sans position fraîche : elle suit dès que le GPS répond.
  if (a.sorte === 'sos' && Date.now() - a.releve > 120_000) {
    const p = await position(), b = toutes().find((y) => !y.fil && y.id === x.id);
    if (p && p.releve > a.releve && b && enCours(b)) await Promise.all(b.envois.map((y) => l.radio.reecrire(y.msg, texteSos({ ...x, ...p }))));
  }
}
export async function saisieAlerte(f: HTMLFormElement) {
  const fils = new FormData(f).getAll('a') as string[];
  if (!fils.length || fils.length > MAX_GENS) { l.avis(fils.length ? `Choisis ${MAX_GENS} personnes au plus : le réseau radio est lent et partagé.` : 'Choisis au moins une personne.'); return; }
  if (f.id === 'partir') { const n = +f.dataset.n!, r = plan.lire().rdv[n - 1]; return lancer({ sorte: 'plan', n, quoi: r.texte, pos: r.pos ?? null, releve: 0 }, fils); }
  // La première part tout de suite avec ce qu'on a; la suivante portera le relevé frais.
  const g = gps.fix && Date.now() - gps.fix.temps < H ? gps.fix : null;
  void demarrerGps();
  return lancer({ sorte: 'sos', n: 0, quoi: f.dataset.quoi!, pos: g, releve: g?.temps ?? 0 }, fils);
}
const ligne = (e: Alerte['envois'][number]): Brut => html`<li class="appele"><i class="${e.reponse ? (e.reponse.r === 'pas' ? 'etat-blesse' : 'etat-ok') : 'etat-inconnu'}">${picto(e.reponse ? (e.reponse.r === 'pas' ? 'etat-malade' : 'etat-ok') : 'proches')}</i><span><b>${nomFil(e.fil)}${e.reponse ? ` ${DIT[e.reponse.r]}` : ''}</b><small class="${!e.reponse && rate(e.etat) ? 'alerte' : ''}">${e.reponse ? `Dit à ${l.heure(e.reponse.le)}` : e.etat === 'recu-par' ? `Rendu à sa radio à ${l.heure(e.le)}, pas encore de réponse` : LIVRE[e.etat]}</small></span></li>`;

// ------------------------------------------------------------------ On part
export function vuePartir(cle?: string): Brut {
  const titre = 'On part';
  const a = cle ? toutes().find((x) => x.cle === cle) : mienne('plan');
  if (!a && !pret()) return sansRadio(titre);
  if (a) return html`${entete(titre, true)}<section class="ici"><p>${a.fil ? `${a.de} part au` : 'Vous partez au'}</p><p class="grand">Point ${a.n}</p><p><b>${nomPoint(a)}</b>${a.pos ? `, ${ou(a.pos)}` : ''}</p></section>
    ${a.finie ? html`<p class="alerte">Annulé à ${l.heure(a.finie)}.</p>` : ''}
    ${a.pos ? l.itineraire(a.pos, nomPoint(a)) : html`<p class="note">Ce point n’a pas d’endroit sur la carte.</p>`}
    ${a.fil ? html`${a.surPlace ? html`<p><b>${a.de} est rendu au point ${a.n}.</b></p>` : ''}${a.mienne ? html`<p>${TU[a.mienne.r]}. <span class="${rate(a.mienne.etat) ? 'alerte' : 'note'}">${LIVRE[a.mienne.etat]}.</span></p>` : ''}${a.finie ? '' : boutonsPlan(a)}`
    : html`<ul class="liste">${a.envois.map(ligne)}</ul><p class="note">Renvoyé tout seul pendant deux heures à qui n’a pas répondu.</p>
      <div class="deux">${a.surPlace ? '' : html`<button class="principal" data-a="alerte-la" data-v="${a.cle}">J’y suis</button>`}<button data-a="alerte-fin" data-v="${a.cle}">On ne part plus</button></div>`}`;
  const p = plan.lire(), l3 = p.rdv.map((r, i) => ({ r, i })).filter((x) => x.r.texte || x.r.pos);
  if (!l3.length) return html`${entete(titre, true)}<p>Choisissez d’abord vos points de rencontre. Mettez les mêmes sur chaque cell.</p><a class="bouton principal large" href="#/plan/modifier">Choisir les points</a>`;
  return html`${entete(titre, true)}<p>Où vous retrouvez-vous?</p>${grille(l3.map(({ r, i }) => ({ p: `point-${i + 1}` as Picto, n: r.texte || `Point ${i + 1}`, a: 'alerte-partir', v: String(i + 1), ...(r.pos ? { info: ou(r.pos) } : { info: 'Pas sur la carte' }) })), 'route')}
    <a class="bouton large" href="#/plan">Voir le plan familial</a>`;
}
const boutonsPlan = (a: Alerte) => html`<div class="deux">${a.mienne?.r === 'vais' || a.mienne?.r === 'la' ? '' : html`<button class="principal" data-a="alerte-dire" data-v="vais>${a.cle}">J’y vais</button>`}${a.mienne?.r === 'vais' ? html`<button class="principal" data-a="alerte-dire" data-v="la>${a.cle}">J’y suis</button>` : ''}${a.mienne?.r === 'pas' || a.mienne?.r === 'la' ? '' : html`<button data-a="alerte-dire" data-v="pas>${a.cle}">Je ne peux pas</button>`}</div>`;

// ------------------------------------------------------------------ Détresse
const MAL: Record<(typeof MAUX)[number], [string, Picto]> = { 'blessé': ['Blessé', 'etat-blesse'], malade: ['Malade', 'etat-malade'], 'en danger': ['En danger', 'menace'], 'coincé': ['Coincé, perdu', 'coince'] };
export function vueDetresse(): Brut {
  const titre = 'Détresse', f911 = html`<a class="bouton rouge large" href="tel:911">Appeler le 911</a>`, a = mienne('sos');
  if (!a && !pret()) return html`${entete(titre, true)}${f911}<p>La détresse part par radio MeshCore, quand il n’y a plus de réseau cellulaire. Aucune radio avec un contact n’est jumelée à ce cell.</p><a class="bouton large" href="#/messages">Jumeler une radio</a><div class="deux"><button data-a="lampe" data-v="sos">Lampe SOS</button><button data-a="sifflet">Sifflet</button></div>`;
  if (!a) return html`${entete(titre, true)}<p class="note">Si le cell capte, le 911 d’abord.</p>${f911}<h2>Avertir mes proches par radio</h2><div class="par-deux">${grille(MAUX.map((m) => ({ p: MAL[m][1], n: MAL[m][0], a: 'alerte-sos', v: m })), 'soins')}</div>
    <p class="note">Ta position part avec. Le message se répète jusqu’à ce que quelqu’un réponde.</p>`;
  const oui = a.envois.filter((e) => e.reponse);
  return html`${entete(titre, true)}<section class="ici"><p>${maj1(a.quoi)}, depuis ${l.heure(a.debut)}</p><p class="grand">${oui.length ? 'Quelqu’un l’a vu' : 'Pas encore vu'}</p><p>${a.pos ? `Position de ${l.heure(a.releve)}` : 'Recherche de ta position. Va dehors si tu peux'}</p></section>
    ${f911}<ul class="liste">${a.envois.map(ligne)}</ul>
    ${oui.length ? '' : html`<p class="note">${surWeb ? 'Garde l’app ouverte à l’écran.' : 'Garde la radio près de toi. Tu peux éteindre l’écran.'} Renvoyé aux 3 minutes, puis moins souvent.</p>`}
    <div class="deux"><button data-a="lampe" data-v="sos">Lampe SOS</button><button data-a="sifflet">Sifflet</button></div>
    <button class="principal large" data-a="alerte-fin" data-v="${a.cle}">C’est réglé</button>`;
}
const boutonsSos = (a: Alerte) => html`<div class="deux"><button class="principal" data-a="alerte-dire" data-v="arrive>${a.cle}">J’arrive</button><button data-a="alerte-dire" data-v="911>${a.cle}">J’appelle le 911</button></div>`;
function carteSos(a: Alerte): Brut {
  return html`<section class="demande signal"><h2>${a.de} est en détresse : ${a.quoi}</h2><p>${a.pos ? html`<b>${ou(a.pos)}</b>, relevé à ${l.heure(a.releve)}<br>${fmtPos(a.pos)}` : 'Sa position n’est pas connue.'}</p>
    ${a.mienne ? html`<p>${TU[a.mienne.r]}. <span class="${rate(a.mienne.etat) ? 'alerte' : 'note'}">${LIVRE[a.mienne.etat]}.</span></p>${rate(a.mienne.etat) ? boutonsSos(a) : ''}` : boutonsSos(a)}
    ${a.pos ? html`${l.itineraire(a.pos, a.de)}<button class="large" data-a="voir" data-v="${a.pos.lat},${a.pos.lon}">${ico('carte')}Voir sur la carte</button>` : ''}<a class="bouton large" href="#/messages/loin/${encodeURIComponent(a.fil)}">Écrire à ${a.de}</a></section>`;
}

// ------------------------------------------------------------------ Attendre un signe
const attentes = () => pref<Record<string, Attente>>('attentes', {});
const garder = (x: Record<string, Attente>) => { setPref('attentes', x); reglerAvis(); };
const signe = (f: string) => dernierSigne(l.radio.messages, f);
const enHeure = (h: string) => { const [a, b] = h.split(':').map(Number); return `${a} h${b ? ` ${String(b).padStart(2, '0')}` : ''}`; };
const silences = () => Object.entries(attentes()).filter(([f, v]) => bilan(v, signe(f)).etat === 'silence');
let posesAvis = '';
/** Les avis sont donnés à Android d'avance : ils sonnent même si l'app est fermée. Chaque signe reçu les repousse. */
export function reglerAvis() {
  const x = attentes(), plan2 = Object.entries(x).map(([f, v]) => [f, ...avisSilence(v, signe(f))] as [string, number, number]), cle = JSON.stringify([plan2, x]);
  if (cle === posesAvis) return;
  const anciens = posesAvis ? (JSON.parse(posesAvis)[0] as [string, number, number][]).map((y) => y[0]).filter((f) => !x[f]) : [];
  posesAvis = cle;
  for (const f of anciens) for (const k of [0, 1]) void signaux.aviser(0, '', '', numeroAvis(`silence|${f}|${k}`));
  for (const [f, un, deux] of plan2) [un, deux].forEach((q, k) => void signaux.aviser(q, `${nomFil(f)} devait donner signe avant ${enHeure(x[f].h)}`, 'Rien reçu sur ce cell. Ouvre Survie près de ta radio : elle garde les messages.', numeroAvis(`silence|${f}|${k}`)));
}
function carteSilence([f, v]: [string, Attente]): Brut {
  const p = derniere(f), s = signe(f);
  return html`<section class="demande signal"><h2>Pas de signe de ${nomFil(f)}</h2><p>Attendu avant ${enHeure(v.h)}. ${s ? `Dernier message ${l.ilYA(s)}.` : 'Aucun message reçu à ce jour.'}</p>
    ${p ? html`<button class="large" data-a="voir" data-v="${p.pos.lat},${p.pos.lon}">${ico('carte')}Dernière position, ${l.ilYA(p.temps)}</button>` : html`<p class="note">Sa position n’a jamais été reçue.</p>`}
    <button class="principal large" data-a="silence-demander" data-v="${f}">Lui demander comment ça va</button><div class="deux"><button data-a="silence-repit" data-v="${f}">Attendre 1 h</button><button data-a="silence-regle" data-v="${f}">C’est réglé</button></div>
    <p class="note">Souvent une radio éteinte ou hors de portée.</p></section>`;
}
export function vueSilence(): Brut {
  const titre = 'Attendre un signe', x = attentes();
  if (!pret()) return sansRadio(titre);
  return html`${entete(titre, true)}${silences().map(carteSilence)}<p>Sans nouvelles à l’heure dite, ce cell t’avertit. N’importe quel message reçu compte.</p>
    <form id="silence">${gens().map((c) => { const f = c.f, v = x[f], b = v && bilan(v, signe(f)); return html`<fieldset><legend>${c.nom}</legend>${b ? html`<p class="${b.etat === 'silence' ? 'alerte' : 'note'}">${b.etat === 'ok' ? `A donné signe ${l.ilYA(signe(f))}.` : b.etat === 'silence' ? 'Aucun signe reçu.' : `Attendu avant ${enHeure(v.h)}.`}</p>` : ''}
      <div class="deux"><label>Attendre<select name="q:${f}"><option value="">Non</option><option value="1" ${v && !v.jour ? 'selected' : ''}>Une fois</option><option value="2" ${v?.jour ? 'selected' : ''}>Chaque jour</option></select></label><label>Avant<input type="time" name="h:${f}" value="${v?.h ?? '20:00'}"></label></div></fieldset>`; })}
      <button class="principal large">Enregistrer</button></form>${ecouteNote()}`;
}
export async function saisieSilence(f: HTMLFormElement) {
  const d = new FormData(f), avant = attentes(), x: Record<string, Attente> = {};
  for (const c of gens()) { const k = c.f, q = d.get(`q:${k}`), h = String(d.get(`h:${k}`)); if (!q || !/^\d\d:\d\d$/.test(h)) continue; const v = avant[k], jour = q === '2'; x[k] = v && v.h === h && v.jour === jour && bilan(v, signe(k)).etat !== 'ok' ? v : { h, jour, depuis: Date.now() }; }
  garder(x); if (Object.keys(x).length) await rappel.permettre();
  l.avis(Object.keys(x).length ? 'C’est noté.' : 'Plus personne à attendre.'); (document.activeElement as HTMLElement | null)?.blur(); l.dessiner();
}

// ------------------------------------------------------------------ Rester à l'écoute
/** Une alerte ne sert à rien si le cell de l'autre dort : ce choix garde la radio écoutée, écran éteint. */
const ecoute = () => pref('ecoute', true);
const ecouteNote = () => (surWeb ? '' : html`<label class="case"><input type="checkbox" id="ecoute" ${ecoute() ? 'checked' : ''}><span><b>Rester à l’écoute</b><small>Sans ça, Android peut endormir Survie, et une alerte n’arrive qu’à l’ouverture de l’app.</small></span></label>`);
export const caseEcoute = () => (l.radio.appareil ? ecouteNote() : html``);
const accorderEcoute = () => void veille.tenir('ecoute', ecoute() && l.radio.appareil ? 'À l’écoute de ta radio.' : null);
document.addEventListener('change', (e) => { const c = e.target as HTMLInputElement; if (c.id !== 'ecoute') return; setPref('ecoute', c.checked); accorderEcoute(); if (c.checked) void rappel.permettre(); });

// ------------------------------------------------------------------ Relais
let demande: { t: number; pos: Pos } | null = null, dit = '', enDemande = false;
const note = () => pref('relaisActif', false);
export async function tourRelais(force2 = false) {
  const p = gps.fix; if (!note() || enDemande) return;
  if (!p || Date.now() - p.temps > 90_000 || p.precision > 100) { dit = 'En attente du signal GPS.'; return; }
  if (!force2 && !doitDemander(demande, p)) return;
  if (l.radio.statut !== 'connecte') { dit = 'Radio pas connectée.'; if (l.radio.statut === 'absent') void l.radio.connecter(); return; }
  enDemande = true; demande = { t: Date.now(), pos: { lat: p.lat, lon: p.lon } };
  try {
    const r = await l.radio.relaisAutour();
    relais.noter(demande.pos, r); dit = `À ${l.heure(demande.t)} : ${r.length ? `${r.length} relais ${r.length > 1 ? 'ont' : 'a'} répondu` : 'aucun relais'}.`;
  } catch (e) { dit = (e as Error).message === 'refus' ? 'Ta radio refuse la demande : mets son logiciel MeshCore à jour.' : 'Demande pas partie. Je réessaie dans une minute.'; if ((e as Error).message === 'refus') { setPref('relaisActif', false); accorderRelais(); } }
  finally { enDemande = false; l.redessiner(); }
}
const accorderRelais = () => void veille.tenir('relais', note() ? 'Je note où les relais répondent.' : null);
const leRelais = (cle: string) => l.radio.contacts.find((c) => c.cle.startsWith(cle));
const nomRelais = (cle: string) => leRelais(cle)?.nom ?? `Relais ${cle.slice(0, 6)}`;
export const pointsRelais = () => relais.mesures.map((m) => ({ lat: m.lat, lon: m.lon, force: force(m) }));
export function feuilleRelais(i: number) {
  const m = relais.mesures[i]; if (!m) return;
  l.feuille(html`<h2>${m.r.length ? `${m.r.length} relais ici` : 'Aucun relais ici'}</h2><p class="note">Noté ${l.ilYA(m.t)}, ${m.n} demande${m.n > 1 ? 's' : ''}.</p>${m.r.length ? html`<ul class="liste">${[...m.r].sort((a, b) => Math.min(b.va, b.vient) - Math.min(a.va, a.vient)).map((e) => html`<li><span class="ligne"><span><b>${nomRelais(e.cle)}</b><small>Il t’entend à ${Math.round(e.va)} dB, tu l’entends à ${Math.round(e.vient)} dB</small></span></span></li>`)}</ul>` : html`<p class="note">Un relais très occupé peut aussi ne pas répondre. Repasse pour vérifier.</p>`}`);
}
export const legendeRelais = () => html`<p class="legende-relais"><i class="bon"></i>Passe bien<i class="faible"></i>Faible<i class="rien"></i>Rien</p>`;
export function vueRelais(): Brut {
  const titre = 'Où ma radio passe', n = relais.mesures.length, li = relais.liste((c) => leRelais(c)?.pos ?? null);
  if (!bluetooth || !l.radio.appareil) return html`${entete(titre, true)}<p>Il te faut une radio MeshCore jumelée.</p><a class="bouton principal" href="#/messages">Aller à Messages</a>`;
  return html`${entete(titre, true)}${note() ? html`<section class="ici"><p>Je note en roulant</p><p class="grand">${n} ${n > 1 ? 'endroits' : 'endroit'}</p><p>${dit || 'Première demande en cours…'}</p></section><button class="large" data-a="relais-stop">Arrêter</button>`
    : html`<p>Roule avec ta radio. Aux 200 m, elle demande quels relais l’entendent, et la carte se colore.</p><button class="principal large" data-a="relais-debut">Commencer</button>`}
    ${n ? html`<a class="bouton large" href="#/carte/relais">${ico('carte')}Voir la carte</a>${legendeRelais()}` : ''}
    ${li.length ? html`<h2>Relais entendus</h2><ul class="liste">${li.slice(0, 8).map((x) => html`<li><span class="ligne"><span><b>${nomRelais(x.cle)}</b><small>${x.places} endroit${x.places > 1 ? 's' : ''}${x.loin ? `, jusqu’à ${fmtDistance(x.loin)}` : ''}</small></span></span></li>`)}</ul>` : ''}
    <p class="note">${surWeb ? 'Garde l’app ouverte à l’écran.' : 'Continue écran éteint.'} La demande ne dit ni qui tu es ni où tu es.</p>
    ${n && !note() ? html`<button class="discret" data-a="relais-effacer">Effacer ces mesures</button>` : ''}`;
}

// ------------------------------------------------------------------ Ce qui attend une réponse
export const clesAlerte = () => [...aRepondreAlerte(toutes()).map((a) => `alerte|${a.cle}`), ...silences().map(([f, v]) => `silence|${f}|${bilan(v, signe(f)).quand}|${v.repit ?? 0}`)];
export const attenteAlertes = (): Brut => html`${mienne('sos') ? html`<a class="bouton rouge large" href="#/proches/detresse">Ta détresse est en cours</a>` : ''}${aRepondreAlerte(toutes()).sort((a, b) => +(b.sorte === 'sos') - +(a.sorte === 'sos')).map((a) => (a.sorte === 'sos' ? carteSos(a) : html`<section class="demande"><h2>${a.de} : on part au point ${a.n}</h2><p><b>${nomPoint(a)}</b>${a.pos ? `, ${ou(a.pos)}` : ''}</p>${boutonsPlan(a)}</section>`))}${silences().map(carteSilence)}`;
/** Dans « Mes proches » : une détresse à laquelle j'ai répondu reste là tant qu'elle n'est pas finie. */
export const suiviAlertes = (): Brut => html`${toutes().filter((a) => a.fil && enCours(a) && a.mienne && a.sorte === 'sos').map(carteSos)}${toutes().filter((a) => enCours(a) && a.sorte === 'plan' && (!a.fil || (a.mienne && a.mienne.r !== 'pas'))).map((a) => html`<a class="ligne seule" href="#/proches/partir${a.fil ? `/${encodeURIComponent(a.cle)}` : ''}"><span><b>On part au point ${a.n}</b><small>${a.fil ? `Avec ${a.de}` : `${a.envois.filter((e) => e.reponse).length} sur ${a.envois.length} ont répondu`}</small></span>${ico('suite')}</a>`)}`;
export const gensAlerte = () => grille([{ p: 'appel', n: 'Faire l’appel', h: '#/proches/appel' }, { p: 'on-part', n: 'On part', h: '#/proches/partir', ton: 'route' }, { p: 'attendre', n: 'Attendre un signe', h: '#/proches/silence', ton: 'savoir' }], 'lien');

/** Une alerte ou une réponse vient d'arriver. */
export function surAlerte(fil: string, de: string, x: LuAlerte, repetee: boolean) {
  const t = toutes(), dire = (titre: string, texte: string, alarme = false) => { l.avis(titre); void signaux.aviser(Date.now() - 1000, titre, texte, numeroAvis(`alerte|${fil}|${x.id}`), alarme); };
  if (x.t === 'rep') {
    const a = t.find((y) => y.id === x.id && (y.fil === '' ? y.envois.some((e) => e.fil === fil) : y.fil === fil)); if (!a) return;
    navigator.vibrate?.([200, 100, 200]); dire(`${de} ${DIT[x.r]}`, a.sorte === 'sos' ? 'En réponse à ta détresse.' : `Point ${a.n} : ${nomPoint(a)}.`); return;
  }
  if (x.t === 'fin') { const a = t.find((y) => y.cle === `${fil}|${x.id}`); if (a) dire(a.sorte === 'sos' ? `${de} : détresse finie` : `${de} : on ne part plus au point ${a.n}`, 'Reçu par MeshCore.'); return; }
  const a = t.find((y) => y.cle === `${fil}|${x.id}`);
  // Répétée, elle ne sonne encore que si je n'ai rien répondu.
  if (!a || a.finie || (repetee && a.mienne)) return;
  navigator.vibrate?.(x.t === 'sos' ? [800, 200, 800, 200, 800] : [300, 100, 300]);
  if (x.t === 'sos') dire(`${de} est en détresse : ${x.quoi}`, x.pos ? `${ou(x.pos)}. Ouvre Survie pour répondre.` : 'Position inconnue. Ouvre Survie pour répondre.', true);
  else dire(`${de} : on part au point ${x.n}`, `${nomPoint(x)}. Ouvre Survie pour répondre en un toucher.`);
}
/** Quelque chose a changé dans la radio ou le temps a passé. */
export function accorderAlertes() { garderGens(); reglerAvis(); void tourAlertes(); }
export function brancherAlerte(x: Lien) { l = x; }
export async function demarrerAlertes() {
  await veille.init(() => { accorderAlertes(); void tourRelais(); });
  // Écran allumé, le silence se montre ici; écran éteint, c'est l'avis d'Android qui sonne.
  const voir = () => { if (!document.hidden && silences().length) l.montrer(); };
  setInterval(voir, 60_000); document.addEventListener('visibilitychange', voir); voir();
  accorderEcoute(); accorderRelais(); accorderAlertes();
  if (note()) { await demarrerGps(); void tourRelais(); }
}
export const ACTIONS_ALERTE: Record<string, (v: string, e: HTMLElement) => void | Promise<void>> = {
  'alerte-partir': (n) => { const r = plan.lire().rdv[+n - 1]; l.feuille(html`<h2>On part au point ${n}?</h2><p><b>${r.texte || RDV[+n - 1]}</b>${r.pos ? `, ${ou(r.pos)}` : ''}</p><form id="partir" data-n="${n}">${cases()}<button class="principal large">${ico('envoyer')}Envoyer</button></form>`); },
  'alerte-sos': (q) => { void demarrerGps(); l.feuille(html`<h2>Détresse : ${q}</h2><form id="sos" data-quoi="${q}"><button class="bouton rouge large">${ico('envoyer')}Envoyer maintenant</button>${cases()}</form>`); },
  'alerte-dire': async (v) => {
    const [r, cle] = v.split('>') as [Rep, string], a = toutes().find((x) => x.cle === cle); if (!a) return;
    l.fermer(); l.avis('Je le dis.');
    const envoi = l.radio.envoyer(a.fil, texteRep(a, r));
    if (a.sorte === 'plan' && r !== 'pas') l.aller(`#/proches/partir/${encodeURIComponent(cle)}`); else if (a.sorte === 'sos') l.aller('#/proches');
    l.dessiner(); const m = await envoi; l.redessiner();
    if (rate(m.etat)) l.avis(`Pas rendu à ${a.de}. Le message est dans Contact : touche « Renvoyer ».`);
  },
  'alerte-la': async (cle) => { const a = toutes().find((x) => x.cle === cle); if (!a) return; l.avis('Je le dis.'); await Promise.all(a.envois.map((e) => l.radio.envoyer(e.fil, texteRep(a, 'la')))); },
  'alerte-fin': async (cle, e) => { const a = toutes().find((x) => x.cle === cle); if (!a || !l.confirmer(e)) return; delete e.dataset.sur; l.avis('Je le dis à tes proches.'); const p = a.envois.map((x) => l.radio.envoyer(x.fil, texteFin(a))); l.dessiner(); void tourAlertes(); await Promise.all(p); },
  'silence-demander': async (f) => { l.avis('Je lui demande.'); garder({ ...attentes(), [f]: { ...attentes()[f], repit: Date.now() + H / 2 } }); l.fermer(); l.redessiner(); const m = await l.radio.envoyer(f, texteAppel(idIntention())); l.avis(`${LIVRE[m.etat]}. Sans réponse, je te le redis dans une demi-heure.`); },
  'silence-repit': (f) => { garder({ ...attentes(), [f]: { ...attentes()[f], repit: Date.now() + H } }); l.fermer(); l.redessiner(); },
  'silence-regle': (f) => { const x = { ...attentes() }; if (x[f].jour) x[f] = { h: x[f].h, jour: true, depuis: Date.now() }; else delete x[f]; garder(x); l.fermer(); l.redessiner(); },
  'relais-debut': async () => { await rappel.permettre(); await demarrerGps(); setPref('relaisActif', true); dit = ''; demande = null; accorderRelais(); l.dessiner(); void tourRelais(); },
  'relais-stop': () => { setPref('relaisActif', false); accorderRelais(); l.dessiner(); },
  'relais-effacer': (_, e) => { if (!l.confirmer(e)) return; relais.effacer(); l.dessiner(); },
};
