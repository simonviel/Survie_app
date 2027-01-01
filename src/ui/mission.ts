import { mission } from '../content/missions';
import { dangers, SORTES, texteDanger, texteFini, type Danger } from '../lib/danger';
import { cap, direction, distance, fmtDistance, fmtPos, type Pos } from '../lib/geo';
import { demarrerGps, gps, surGps } from '../lib/gps';
import { aRepondre, idIntention, lireIntention, numeroAvis, texteEta, textePas, texteQuestion, texteSuite, viennent, type Vue } from '../lib/intention';
import { soleil } from '../lib/marche';
import { choixEta, dureeRetour, finBatterie, limiteTour, minutesVers, MOYENS, vitesseReelle, type Batterie, type Limite, type Moyen } from '../lib/mission';
import { arriveeEstimee, avancer, ecart, jalons, suivre, type Suivi } from '../lib/pas';
import { effacerPoint, garderPoint, points, type Point } from '../lib/points';
import { MAX_GENS } from '../lib/position';
import { pref, setPref } from '../lib/prefs';
import type { EtatMsg, Radio } from '../lib/radio';
import { rappel } from '../lib/rappel';
import { signaux } from '../lib/signaux';
import { retourVers, trace } from '../lib/trace';
import { surWeb } from '../lib/web';
import { actives, heure, lesIntentions, LIVRE, moment, nomFil, partir, quoi, symbole } from './intentions';
import { attente, clesAttente } from './appel';
import { attenteAlertes, clesAlerte } from './alerte';
import { Brut, html, ico } from './html';
import { picto } from './menu';

/** En mission : où je vais, quand revenir, où en sont les autres, et ce qu'il y a de dangereux autour. */
interface Lien { radio: Radio; avis: (t: string) => void; aller: (h: string) => void; feuille: (c: Brut) => void; fermer: () => void; confirmer: (e: HTMLElement) => boolean; redessiner: () => void; tete: () => Brut; tuiles: () => Brut }
let l: Lien;
/** cle : l'intention suivie, vide si je suis parti sans l'annoncer. */
interface Sortie { moyen?: Moyen; cle: string; depart: number; /** Depuis quand on se déplace ainsi. */ debut?: number; pile: Batterie | null; metres: number; /** Le point de contrôle a déjà été proposé. */ passe: boolean; rentre: boolean; /** Heure de l'avis déjà demandé à Android. */ alarme: number; /** Dire où je suis en chemin. */ partage?: boolean; suivi?: { but: string; s: Suivi } | null; /** Le dernier envoi : rendu à combien, sur combien. */ dit?: { t: number; ok: number; sur: number } }
export let sortie = pref<Sortie | null>('sortie', null);
const garder = (s: Sortie | null) => { sortie = s; setPref('sortie', s); };
const changer = (x: Partial<Sortie>) => { if (sortie) garder({ ...sortie, ...x }); };
const MIN = 6e4, H = 36e5, ETAS = [5, 10, 15, 30], AVIS = 8, SUR_PLACE = 100, AUTOUR = 5000;
const dans = (t: number) => { const m = Math.round((t - Date.now()) / MIN); return m <= 0 ? (m > -2 ? 'maintenant' : `il y a ${duree(-m)}`) : `dans ${duree(m)}`; };
const duree = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`);
const ou = (p: Pos) => (gps.fix ? `${fmtDistance(distance(gps.fix, p))} au ${direction(cap(gps.fix, p))}` : fmtPos(p));

const MODES: [Moyen, 'a-pied' | 'a-velo' | 'en-auto', string][] = [['pied', 'a-pied', 'À pied'], ['velo', 'a-velo', 'À vélo'], ['auto', 'en-auto', 'En auto']];
const moyen = (): Moyen => sortie?.moyen ?? pref<Moyen>('moyen', 'pied');
/** La vitesse prévue, puis la vraie dès que le chemin parcouru la dit. */
const kmh = () => (sortie && sortie.moyen === moyen() ? vitesseReelle(trace.points.filter((p) => p[0] >= (sortie!.debut ?? sortie!.depart)), moyen()) : null) ?? MOYENS[moyen()].kmh;
const minutes = (m: number) => minutesVers(m, kmh());
function blocMoyen(): Brut { return html`<div class="route-styles moyens" role="group" aria-label="Comment tu te déplaces">${MODES.map(([m, p, n]) => html`<button data-a="mission-moyen" data-v="${m}" aria-pressed="${m === moyen()}">${picto(p)}<span>${n}</span></button>`)}</div>`; }
/** L'intention suivie; null si je suis parti sans l'annoncer ou si elle est finie. */
export const laMission = (): Vue | null => (sortie?.cle ? lesIntentions().find((v) => v.cle === sortie!.cle) ?? null : null);
/** Ce que la boussole vise en mission. En rentrant, c'est le chemin du retour ou le repli. */
export function butMission(): (Pos & { nom: string }) | null {
  if (sortie?.rentre) { const p = repli(); return p && { lat: p.lat, lon: p.lon, nom: p.nom }; }
  const v = laMission(); return v && { ...v.pos, nom: v.nom || mission(v.m).mot };
}
/** Sans trajet enregistré : la maison ou le ralliement, le plus proche. */
function repli(): Point | null {
  const c = points.filter((p) => p.genre === 'maison' || p.genre === 'ralliement'), f = gps.fix;
  return c.length ? c.reduce((a, b) => (f && distance(f, b) < distance(f, a) ? b : a)) : null;
}

// ------------------------------------------------------------------ Batterie et heure limite
let pile: Batterie | null = null, charge = false;
const prise = () => { if (sortie && (charge || !sortie.pile)) changer({ pile }); };
/** Branché, la mesure repart de zéro. Android tient l'heure des avis; ici on ne fait que les recalculer. */
void (navigator as { getBattery?: () => Promise<{ level: number; charging: boolean } & EventTarget> }).getBattery?.().then((b) => {
  const lire = () => { pile = { t: Date.now(), niveau: b.level }; charge = b.charging; prise(); majMission(); };
  b.addEventListener('levelchange', lire); b.addEventListener('chargingchange', lire); lire();
}).catch(() => {});
function limite(): Limite | null {
  if (!sortie || sortie.rentre) return null;
  const v = laMission(), f = gps.fix, rendu = !!v && !!f && distance(f, v.pos) < SUR_PLACE, lt = trace.points, r = rendu && lt.length > 1 ? retourVers(lt, f!) : null;
  return limiteTour({ depart: sortie.depart, noir: f && moyen() !== 'auto' ? soleil(sortie.depart, f)?.noir ?? null : null, retour: v?.retour ?? null, batterie: charge ? null : finBatterie(sortie.pile, pile), duree: rendu ? (r && dureeRetour(lt, r.reste, moyen())) ?? MIN + (Date.now() - sortie.depart) : null });
}
const POURQUOI = (x: Limite) => (x.cause === 'noirceur' ? `Il fera noir à ${heure(x.fin)}` : x.cause === 'retour' ? `Tu as dit de retour à ${heure(x.fin)}` : `Ta batterie sera presque vide vers ${heure(x.fin)}`);
function texteLimite(): Brut {
  if (!sortie) return html``;
  const x = limite(), v = laMission(), rendu = v && gps.fix && distance(gps.fix, v.pos) < SUR_PLACE, basse = pile && !charge && pile.niveau <= 0.15 ? html`<p class="alerte">Batterie à ${Math.round(pile.niveau * 100)} % : éteins l’écran entre deux regards.</p>` : '';
  if (sortie.rentre) return html`<div class="limite"><small>Tu rentres${v?.retour ? '. Attendu à' : ''}</small>${v?.retour ? html`<b>${heure(v.retour)}</b><small>${dans(v.retour)}</small>` : ''}</div>${basse}`;
  if (!x) return html`<p class="note">${moyen() === 'auto' ? 'Aucune heure limite : en auto, la noirceur ne compte pas, et tu n’as pas dit d’heure de retour.' : 'Aucune heure limite : il fait déjà noir et tu n’as pas dit d’heure de retour.'}</p>${basse}`;
  const tard = x.h < Date.now();
  return html`<div class="limite ${tard ? 'tard' : x.h - Date.now() < 15 * MIN ? 'bientot' : ''}"><small>${tard ? 'Reviens maintenant. C’était' : rendu ? 'Repars au plus tard à' : 'Demi-tour au plus tard à'}</small><b>${heure(x.h)}</b><small>${tard ? '' : `${dans(x.h)}. `}${POURQUOI(x)}</small></div>${basse}`;
}
/** L'avis Android suit l'heure limite. Il sonne aussi écran éteint. */
function reglerAlarme() {
  if (!sortie) return;
  const x = limite(), h = x && x.h > Date.now() ? Math.round(x.h) : 0;
  if (h ? Math.abs(h - sortie.alarme) < 3 * MIN : !sortie.alarme || sortie.alarme < Date.now()) return;
  changer({ alarme: h });
  void signaux.aviser(h, 'Fais demi-tour maintenant', x ? `${POURQUOI(x)}.` : '', AVIS);
}

// ------------------------------------------------------------------ ETA
/** Les personnes avec qui je suis en route : ceux qui viennent à ma mission, ou la personne qui l'a annoncée. */
const avec = (v: Vue) => (v.moi ? viennent(v).map((e) => e.fil) : v.reponse?.quand && !v.reponse.perime ? [v.fil] : []);
const loin = (v: Vue) => (gps.fix ? distance(gps.fix, v.pos) : null);
export const enAttente = () => actives().flatMap((v) => aRepondre(v).map((x) => ({ v, ...x })));
const boutonsEta = (v: Vue, fil: string) => { const d = loin(v), m = d === null ? null : minutes(d), long = m !== null && m > ETAS.at(-1)! ? Math.ceil(m / 5) * 5 : 0, bon = m === null || d! < SUR_PLACE || long ? null : choixEta(m, ETAS); return html`<div class="etas">${ETAS.map((x) => html`<button class="${x === bon ? 'principal' : ''}" data-a="eta-dire" data-v="${x}>${v.cle}>${fil}"><b>${x}</b>min</button>`)}${long ? html`<button class="principal" data-a="eta-dire" data-v="${long}>${v.cle}>${fil}">${duree(long)}, ${MOYENS[moyen()].mot}</button>` : html`<button class="${d !== null && d < SUR_PLACE ? 'principal' : ''}" data-a="eta-dire" data-v="0>${v.cle}>${fil}">Sur place</button>`}${v.moi ? '' : html`<button data-a="eta-plus" data-v="${v.cle}">Je ne viens plus</button>`}</div>${bon !== null ? html`<p class="note">${MOYENS[moyen()].mot[0].toUpperCase()}${MOYENS[moyen()].mot.slice(1)}, il te reste environ ${duree(m!)}.</p>` : ''}`; };
const question = (x: { v: Vue; fil: string; pas: { metres: number | null; quand: number } }) => html`<section class="demande"><h2>${nomFil(x.fil)} demande ton ETA</h2><p>${quoi(x.v)}${x.pas.metres === null ? '' : `. À ${fmtDistance(x.pas.metres)} du but à ${heure(x.pas.quand)}`}</p>${boutonsEta(x.v, x.fil)}</section>`;
export const questions = () => html`${attenteAlertes()}${attente()}${enAttente().map(question)}`;
const rate = (e: EtatMsg) => e === 'echec' || e === 'sans-reponse';
function uneETA(v: Vue, fil: string): Brut {
  const e = v.route[fil], s = e?.sienne, q = e?.demandee, attend = q && (!s || s.le < q.le), r = v.moi ? v.envois.find((x) => x.fil === fil)?.reponse?.quand : null;
  const p = e?.positions.at(-1), neuf = p && (!s || p.quand > s.le), arr = neuf && !s?.place ? arriveeEstimee(e.positions, v.pos) : null;
  const la = p && !s?.place ? html`<small class="${p.arret || Date.now() - p.quand > H ? 'alerte' : ''}">${fmtDistance(distance(p.pos, v.pos))} du but ${dans(p.quand)}${p.arret ? `, même endroit depuis ${duree(p.arret)}` : ''}${arr ? `. À ce rythme, là vers ${heure(arr)}` : ''}</small>` : '';
  const dit = s ? (s.place ? `Sur place depuis ${heure(s.quand)}` : s.quand < Date.now() - 2 * MIN ? `Devait arriver à ${heure(s.quand)}` : `Arrive à ${heure(s.quand)}, ${dans(s.quand)}`) : r ? `A dit ${heure(r)}` : p ? '' : 'Pas encore d’ETA';
  return html`<li><span class="ligne"><span><b>${nomFil(fil)}</b><small class="${s && !s.place && s.quand < Date.now() - 2 * MIN ? 'alerte' : ''}">${dit}</small>${la}${attend ? html`<small class="${rate(q!.etat) ? 'alerte' : ''}">${rate(q!.etat) ? LIVRE[q!.etat] : `ETA demandée à ${heure(q!.quand)}, ${q!.etat === 'recu-par' ? 'rendue à sa radio' : 'envoyée'}`}</small>` : ''}</span></span></li>`;
}
const proche = (v: Vue) => (loin(v) ?? Infinity) <= sortie!.metres;
/** Au point de contrôle, et pas demandé depuis dix minutes : le bouton passe en haut de l'écran. */
const aProposer = (v: Vue) => { const g = avec(v); return g.length > 0 && proche(v) && !g.some((f) => (v.route[f]?.demandee?.le ?? 0) > Date.now() - 10 * MIN); };
const boutonDemander = (v: Vue) => html`<button class="large ${aProposer(v) ? 'principal' : ''}" data-a="eta-demander" data-v="${v.cle}">${ico('envoyer')}Demander l’ETA${proche(v) ? `, à ${fmtDistance(loin(v)!)} du but` : ''}</button>`;
/** Ce que l'app propose, d'après la distance : des endroits, pas des minutes. */
function blocPartage(v: Vue, n: number): Brut {
  const s = sortie!, d = loin(v), total = s.partage && s.suivi ? s.suivi.s.total : d ?? 0, l0 = jalons(total, moyen()).filter((x) => d === null || x < d), km = l0.map(fmtDistance);
  const quand = `${km.length ? `À ${km.length > 1 ? `${km.slice(0, -1).join(', ')} et ${km.at(-1)}` : km[0]} du but, puis à l’arrivée` : 'À l’arrivée'}. Jamais plus d’une fois aux ${ecart(n) / MIN} min.`;
  return html`<label class="case partage"><input type="checkbox" id="partage-pas" ${s.partage ? 'checked' : ''}><span><b>Dire où je suis en chemin</b><small>${quand}</small>${s.partage && s.dit ? html`<small class="${s.dit.ok < s.dit.sur ? 'alerte' : ''}">Dernier envoi à ${heure(s.dit.t)}, rendu à ${s.dit.ok} sur ${s.dit.sur}</small>` : ''}</span></label>`;
}
/** Dit où je suis si un endroit prévu est passé, si je suis rendu, ou si je n'avance plus. */
async function direPas() {
  const v = laMission(), f = gps.fix, s = sortie; if (!s?.partage || s.rentre || !v || v.suite || (!v.moi && v.rentre) || !f || f.precision > 100 || Date.now() - f.temps > 3 * MIN) return;
  const gens = avec(v), but = `${v.pos.lat},${v.pos.lon}`; if (!gens.length) return;
  let texte = '';
  if (s.suivi?.but !== but) { const n = suivre(f, v.pos, Date.now(), moyen()); changer({ suivi: { but, s: n } }); texte = n.rendu ? texteEta(v, 0) : textePas(v, f, 0, f.temps); }
  else {
    const r = avancer(s.suivi.s, f, v.pos, Date.now(), gens.length);
    if (r.raison || r.s.ancre !== s.suivi.s.ancre) changer({ suivi: { but, s: r.s } });
    if (r.raison) texte = r.raison === 'rendu' ? texteEta(v, 0) : textePas(v, f, r.raison === 'arret' || r.arret >= 20 ? r.arret : 0, f.temps);
  }
  if (!texte) return;
  const t = Date.now(), l0 = await Promise.all(gens.map((x) => l.radio.envoyer(x, texte)));
  changer({ dit: { t, ok: l0.filter((m) => m.etat === 'recu-par').length, sur: gens.length } }); if (location.hash === '#/mission') l.redessiner();
}
function equipe(v: Vue): Brut {
  const gens = avec(v), non = v.moi ? v.envois.filter((e) => !e.annule && e.reponse && !e.reponse.quand).map((e) => nomFil(e.fil)) : [];
  if (!gens.length) return html`${non.length ? html`<p>${non.join(', ')} ne ${non.length > 1 ? 'viennent' : 'vient'} pas.</p>` : ''}<p class="note">${v.moi ? 'Personne n’a dit « Je viens » pour l’instant.' : 'Tu n’as pas répondu « Je viens ».'}</p>`;
  return html`<h2>Avec toi</h2><ul class="liste">${gens.map((f) => uneETA(v, f))}</ul>${non.length ? html`<p class="alerte">${non.join(', ')} ne ${non.length > 1 ? 'viennent' : 'vient'} pas : n’attends pas.</p>` : ''}
    ${aProposer(v) ? '' : boutonDemander(v)}
    ${blocPartage(v, gens.length)}
    <details><summary>Dire où j’en suis</summary>${gens.length > 1 ? html`<div class="etas">${ETAS.map((x) => html`<button data-a="eta-dire" data-v="${x}>${v.cle}>"><b>${x}</b>min</button>`)}<button data-a="eta-dire" data-v="0>${v.cle}>">Sur place</button></div>` : boutonsEta(v, gens[0])}
    <label>Proposer le point de contrôle à<select id="controle">${[...new Set([200, 500, 1000, 2000, ...(moyen() === 'pied' ? [] : [5000]), ...(moyen() === 'auto' ? [10_000] : []), sortie!.metres])].sort((a, b) => a - b).map((m) => html`<option value="${m}" ${m === sortie!.metres ? 'selected' : ''}>${fmtDistance(m)} du but</option>`)}</select></label></details>`;
}

// ------------------------------------------------------------------ Dangers
/** Les miens sont des points; ceux des autres se lisent dans leurs messages. */
const masques = () => new Set(pref<string[]>('dangersMasques', []));
export const recus = () => { const m = masques(); return dangers(l.radio.messages).filter((d) => d.fil && !d.fini && !m.has(d.cle)); };
const lesDangers = () => [...points.filter((p) => p.genre === 'danger').map((p) => ({ nom: p.nom, pos: { lat: p.lat, lon: p.lon }, h: `#/carte/voir/${p.lat.toFixed(5)},${p.lon.toFixed(5)}/${encodeURIComponent(p.nom)}/danger`, de: '', vu: p.temps })), ...recus().map((d) => ({ nom: d.quoi, pos: d.pos, h: `#/carte/danger/${encodeURIComponent(d.cle)}`, de: d.de, vu: d.vu }))];
function autour(): Brut {
  const f = gps.fix, v = laMission(); if (!f) return html``;
  const a = lesDangers().map((d) => ({ ...d, m: distance(f, d.pos), but: v ? distance(v.pos, d.pos) : Infinity })).filter((d) => d.m < AUTOUR || d.but < 1000).sort((x, y) => x.m - y.m);
  return html`${a.length ? html`<h2>Dangers autour</h2><ul class="liste">${a.slice(0, 5).map((d) => html`<li><a class="ligne" href="${d.h}"><span><b>${d.nom}</b><small class="${d.m < 300 ? 'alerte' : ''}">${d.m < 20 ? 'Ici' : `${fmtDistance(d.m)} au ${direction(cap(f, d.pos))}`}${d.but < 300 ? ', près du but' : ''}. ${d.de ? `Vu par ${d.de}` : 'Vu'} ${dans(d.vu)}</small></span></a></li>`)}</ul>` : ''}`;
}
export function feuilleDanger(cle: string) {
  const d = dangers(l.radio.messages).find((x) => x.cle === cle); if (!d) { l.avis('Ce danger n’est plus sur ce cell.'); return; }
  l.feuille(html`<h2>${d.quoi}</h2><p>${d.fini ? 'C’est réglé. ' : ''}Vu par ${d.de || 'toi'} ${dans(d.vu)}, à ${heure(d.vu)}.</p><p class="note">${fmtPos(d.pos)}${gps.fix ? ` : ${ou(d.pos)}` : ''}</p>${d.fil ? html`<a class="bouton large" href="#/messages/loin/${encodeURIComponent(d.fil)}">Écrire à ${d.de}</a><button class="large" data-a="danger-masquer" data-v="${cle}">Retirer de ma carte</button>` : ''}`);
}
/** Sur la feuille d'un de mes points de danger : qui le sait, et dire que c'est réglé. */
export function suiteDanger(id: string): Brut {
  const d = dangers(l.radio.messages).find((x) => x.cle === `moi|${id.replace(/^danger-/, '')}`); if (!id.startsWith('danger-') || !d || d.fini) return html``;
  return html`<ul class="liste">${d.envois.map((e) => html`<li><span class="ligne"><span><b>${nomFil(e.fil)}</b><small class="${rate(e.etat) ? 'alerte' : ''}">${LIVRE[e.etat]}</small></span></span></li>`)}</ul>${d.envois.some((e) => rate(e.etat)) ? html`<button class="large" data-a="danger-renvoyer" data-v="${id}">Renvoyer à qui ne l’a pas</button>` : ''}<button class="large" data-a="danger-fini" data-v="${id}">C’est réglé, le dire aux autres</button>`;
}
export function feuilleSignaler(pos?: Pos) {
  const p = pos ?? gps.fix, v = laMission(), gens = l.radio.contacts.filter((c) => c.type === 1), dedans = new Set(v ? (v.moi ? v.envois.filter((e) => !e.annule).map((e) => e.fil) : [v.fil]) : gens.length <= MAX_GENS ? gens.map((c) => l.radio.filContact(c)) : []);
  if (!p) { l.avis('Je ne sais pas où tu es. Garde le doigt sur la carte, à l’endroit du danger.'); l.aller('#/carte'); return; }
  l.feuille(html`<h2>Signaler un danger</h2><p class="note">${pos ? '' : `À ta position${gps.fix && Date.now() - gps.fix.temps > 2 * MIN ? `, relevée ${dans(gps.fix.temps)}` : ''} : `}${fmtPos(p)}</p><form id="danger" data-lat="${p.lat}" data-lon="${p.lon}">
    <fieldset><legend>Quoi</legend>${SORTES.map((s) => html`<label class="puce"><input type="radio" name="s" value="${s}"><span>${s}</span></label>`)}</fieldset><label>En tes mots (facultatif)<input name="t" maxlength="40" autocomplete="off" placeholder="Pont effondré"></label>
    ${gens.length ? html`<fieldset><legend>À qui, ${MAX_GENS} personnes au plus</legend>${gens.map((c) => html`<label class="case"><input type="checkbox" name="a" value="${l.radio.filContact(c)}" ${dedans.has(l.radio.filContact(c)) ? 'checked' : ''}><span>${c.nom}</span></label>`)}</fieldset>` : html`<p class="note">Aucun contact MeshCore : le danger restera sur ta carte seulement.</p>`}
    <button class="principal large">Signaler</button></form>`);
}
export async function saisieDanger(f: HTMLFormElement) {
  const x = new FormData(f), fils = x.getAll('a') as string[], q = [x.get('s'), String(x.get('t') ?? '').trim()].filter(Boolean).join(', ').replace(/[#\s]+/g, ' ').slice(0, 60), d = { id: idIntention(), quoi: q, pos: { lat: +f.dataset.lat!, lon: +f.dataset.lon! }, vu: Date.now() };
  if (!q) { l.avis('Choisis ce que tu as vu, ou écris-le.'); return; }
  if (fils.length > MAX_GENS) { l.avis(`Choisis ${MAX_GENS} personnes au plus : le réseau radio est lent et partagé.`); return; }
  await garderPoint({ id: `danger-${d.id}`, genre: 'danger', nom: q, ...d.pos, temps: d.vu });
  l.fermer(); l.avis(fils.length ? 'Sur ta carte. J’avertis les autres.' : 'Sur ta carte.'); l.redessiner();
  const r = await Promise.all(fils.map((x) => l.radio.envoyer(x, texteDanger(d)))), n = r.filter((m) => m.etat === 'recu-par').length;
  if (fils.length) l.avis(n === fils.length ? 'Tous l’ont reçu.' : `Reçu par ${n} sur ${fils.length}. Ouvre le point sur la carte pour le renvoyer.`);
}
export function surDanger(fil: string, de: string) {
  const d = dangers(l.radio.messages).filter((x) => x.fil === fil).sort((a, b) => b.vu - a.vu), dernier = l.radio.messages.filter((m) => m.fil === fil && m.etat === 'entrant').at(-1), x = d.find((y) => dernier?.texte.endsWith(`#${y.id}`)); if (!x) return;
  const t = x.fini ? `${de} : réglé, ${x.quoi}` : `${de} signale : ${x.quoi}`;
  l.avis(t); navigator.vibrate?.(x.fini ? 100 : [300, 100, 300]);
  void signaux.aviser(Date.now() - 1000, t, gps.fix ? `À ${ou(x.pos)}.` : 'Ouvre la carte de Survie.', numeroAvis(`danger|${x.cle}`));
}

// ------------------------------------------------------------------ L'écran
function choisir(): Brut {
  const a = actives().filter((v) => !v.rentre && (v.moi || v.reponse?.quand !== null || !v.reponse) && v.debut - Date.now() < 24 * H);
  return html`${a.length ? html`<h2>Laquelle?</h2>${a.map((v) => html`<button class="large depart" data-a="mission-debut" data-v="${v.cle}"><i class="plaque">${symbole(v.m)}</i><span><b>${quoi(v)}</b><small>${v.moi ? 'Moi' : v.de}, ${moment(v)}</small></span></button>`)}` : html`<p>Dis où tu vas : les autres le voient sur leur carte, et ton cell te dit quand faire demi-tour.</p>`}
    <a class="bouton large ${a.length ? '' : 'principal'}" href="#/intention">Annoncer où je vais</a><button class="large" data-a="mission-debut" data-v="">Partir sans l’annoncer</button>`;
}
export function vueMission(): Brut {
  if (!sortie) return html`${questions()}${blocMoyen()}${choisir()}<h2>Sur le terrain</h2>${l.tuiles()}`;
  const v = laMission(), fini = v && !v.moi && (v.rentre || v.suite);
  return html`${questions()}
    ${sortie.cle && !v ? html`<p class="alerte">Cette mission n’est plus sur ce cell.</p>` : ''}${fini ? html`<p class="alerte">${v!.de} ${v!.suite === 'De retour' ? 'est de retour' : 'a annulé et rentre'}. N’y va pas pour rien.</p>` : ''}
    ${v ? html`<div class="mission-tete"><i class="plaque">${symbole(v.m)}</i><span><small>${v.moi ? moment(v) : `${v.de}, ${moment(v)}`}</small><h1>${quoi(v)}</h1></span></div>` : ''}
    ${v && !sortie.rentre && !fini && aProposer(v) ? boutonDemander(v) : ''}<div id="mission-limite">${texteLimite()}</div>${l.tete()}
    ${blocMoyen()}
    ${v && !sortie.rentre && !fini ? equipe(v) : ''}
    <div class="deux"><button data-a="danger-signaler">${ico('danger')}Danger ici</button>${sortie.rentre ? '' : html`<button data-a="mission-rentrer">J’annule, je rentre</button>`}</div>
    <button class="large ${sortie.rentre || fini ? 'principal' : ''}" data-a="mission-fin">Je suis de retour</button>
    <div id="mission-dangers">${autour()}</div>${l.tuiles()}`;
}
/** À chaque position et aux 30 secondes : seulement ce qui bouge, pour ne pas voler un toucher. */
export function majMission() {
  if (!sortie || !l) return;
  const v = laMission(), d = v && loin(v);
  reglerAlarme(); void direPas();
  if (v && !sortie.passe && !sortie.rentre && d !== null && d <= sortie.metres && avec(v).length) {
    changer({ passe: true }); navigator.vibrate?.([200, 100, 200]); if (location.hash !== '#/mission') l.avis(`Tu es à ${fmtDistance(d)} du but. Demande l’ETA aux autres?`);
    if (document.hidden) void signaux.aviser(Date.now() - 1000, `À ${fmtDistance(d)} du but`, 'Ouvre Survie pour demander l’ETA aux autres.', AVIS + 1_900_000);
    if (location.hash === '#/mission') l.redessiner();
    return;
  }
  for (const [s, c] of [['#mission-limite', texteLimite], ['#mission-dangers', autour]] as const) { const e = document.querySelector<HTMLElement>(s), t = c().s; if (e && e.dataset.vu !== t) { e.dataset.vu = t; e.innerHTML = t; } }
}
const controle = () => pref(`controle-${moyen()}`, moyen() === 'pied' ? pref('controle', 500) : MOYENS[moyen()].metres);
/** Le trajet s'enregistre dès le départ : sans lui, pas de chemin du retour. */
async function partirEnMission(cle: string) {
  if (!trace.actif && trace.points.length > 1) await trace.garder(`Trajet du ${new Date(trace.points[0][0]).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' })}`);
  trace.revenir(null);
  garder({ cle, depart: Date.now(), pile: pile && { ...pile, t: Date.now() }, moyen: moyen(), debut: Date.now(), metres: controle(), passe: false, rentre: false, alarme: 0, partage: pref('partagePas', false), suivi: null });
  l.aller('#/mission'); l.redessiner();
  await rappel.permettre();
  try { if (!trace.actif) await trace.demarrer(); else await demarrerGps(); l.avis(surWeb ? 'C’est parti. Garde l’app ouverte à l’écran.' : 'C’est parti. Ton chemin s’enregistre, même écran éteint.'); } catch (e) { l.avis(`Ton chemin ne s’enregistre pas. ${(e as Error).message}`); }
  if (cle) void trace.reveiller(true);
  reglerAlarme(); l.redessiner(); void direPas();
}
const trouver = (cle: string) => lesIntentions().find((v) => v.cle === cle);
export const ACTIONS_MISSION: Record<string, (v: string, e: HTMLElement) => void | Promise<void>> = {
  'mission-debut': (cle) => partirEnMission(cle),
  'mission-moyen': (m) => { setPref('moyen', m); if (sortie && sortie.moyen !== m) { changer({ moyen: m as Moyen, debut: Date.now(), suivi: null, passe: false }); changer({ metres: controle() }); reglerAlarme(); void direPas(); } l.redessiner(); },
  'eta-demander': async (cle) => { const v = trouver(cle); if (!v) return; const t = texteQuestion(v, loin(v)); l.avis('Je leur demande.'); changer({ passe: true }); await Promise.all(avec(v).map((f) => partir(f, t))); },
  'eta-dire': async (x) => { const [min, cle, fil] = x.split('>'), v = trouver(cle); if (!v) return; const t = texteEta(v, +min), a = fil ? [fil] : avec(v); l.fermer(); l.avis(+min ? `ETA ${min} min : je le dis.` : 'Sur place : je le dis.'); await Promise.all(a.map((f) => partir(f, t))); },
  'eta-plus': async (cle, e) => { const v = trouver(cle); if (!v || !l.confirmer(e)) return; delete e.dataset.sur; l.fermer(); if (sortie?.cle === cle) rentrer(); await partir(v.fil, texteSuite('Je ne viens pas', v)); },
  'mission-rentrer': async (_, e) => {
    if (!l.confirmer(e)) return; delete e.dataset.sur;
    const v = laMission(); rentrer();
    if (!v || v.suite) return;
    if (v.moi) await Promise.all(v.envois.filter((x) => !x.annule).map((x) => partir(x.fil, texteSuite('J’annule, je rentre', v))));
    else if (v.reponse?.quand) await partir(v.fil, texteSuite('Je ne viens pas', v));
  },
  'mission-fin': async (_, e) => {
    if (!l.confirmer(e)) return; delete e.dataset.sur;
    const v = laMission(); void signaux.aviser(0, '', '', AVIS); garder(null); void trace.reveiller(false); trace.revenir(null);
    if (trace.points.length > 1) await trace.garder(`${v ? quoi(v) : 'Sortie'}, ${new Date().toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' })}`.slice(0, 60)); else if (trace.actif) await trace.jeter();
    l.avis('Content de te savoir de retour. Ton trajet est gardé.'); l.redessiner();
    if (v?.moi && !v.suite) { void signaux.aviser(0, '', '', numeroAvis(v.cle)); await Promise.all(v.envois.filter((x) => !x.annule).map((x) => partir(x.fil, texteSuite('De retour', v)))); }
  },
  'danger-signaler': () => feuilleSignaler(),
  'danger-ici': (v) => { const [lat, lon] = v.split(',').map(Number); feuilleSignaler({ lat, lon }); },
  'danger-masquer': (cle) => { setPref('dangersMasques', [...masques(), cle].slice(-200)); l.fermer(); l.redessiner(); },
  'danger-renvoyer': async (id) => { const d = trouverMien(id); for (const e of d?.envois ?? []) if (rate(e.etat)) await l.radio.renvoyer(e.msg); },
  'danger-fini': async (id, e) => { if (!l.confirmer(e)) return; const d = trouverMien(id); await effacerPoint(id); l.fermer(); l.redessiner(); if (d) await Promise.all(d.envois.map((x) => partir(x.fil, texteFini(d)))); },
};
const trouverMien = (id: string): Danger | undefined => dangers(l.radio.messages).find((d) => d.cle === `moi|${id.replace(/^danger-/, '')}`);
/** La boussole vise le chemin parcouru à l'envers; sans trajet, la maison ou le ralliement. */
function rentrer() {
  changer({ rentre: true }); void signaux.aviser(0, '', '', AVIS); changer({ alarme: 0 });
  if (trace.points.length > 1) trace.revenir('cours');
  void demarrerGps();
  l.avis(trace.points.length > 1 ? 'La flèche te ramène par où tu es passé.' : repli() ? `La flèche vise ${repli()!.nom}.` : 'Pas de trajet ni de point de repli : ouvre la carte.');
  l.redessiner();
}
document.addEventListener('change', (e) => {
  const c = e.target as HTMLInputElement; if (c.id !== 'partage-pas') return;
  setPref('partagePas', c.checked); changer({ partage: c.checked, suivi: null, dit: undefined });
  l.avis(c.checked ? 'Les autres te verront avancer.' : 'Tu ne dis plus où tu es.'); void direPas(); l.redessiner();
});
document.addEventListener('change', (e) => { const s = e.target as HTMLSelectElement; if (s.id !== 'controle') return; setPref(`controle-${moyen()}`, +s.value); changer({ metres: +s.value, passe: false }); majMission(); });
/** Quelqu'un demande mon ETA : la réponse est à un toucher, où que je sois dans l'app. */
const cles = () => [...clesAlerte(), ...clesAttente(), ...enAttente().map((x) => `eta|${x.pas.msg}`)], montrees = new Set<string>();
export function surQuestion() {
  // Fermée sans répondre, elle ne revient pas d'elle-même : elle reste en tête de l'accueil.
  const f = document.querySelector<HTMLElement>('#feuille'), l0 = cles(), neuve = l0.some((c) => !montrees.has(c));
  if (neuve && (!f?.hidden || document.activeElement?.closest('form'))) return;
  l0.forEach((c) => montrees.add(c));
  if (neuve && !['', '#/', '#/mission'].includes(location.hash)) l.feuille(html`<div data-questions>${questions()}</div>`);
}
export const majQuestions = () => { const e = document.querySelector('#feuille [data-questions]'); if (!e || e.querySelector('[data-sur]')) return; if (cles().length) e.innerHTML = questions().s; else l.fermer(); };
export const brancherMission = (x: Lien) => {
  l = x; let vu = 0; if (sortie?.cle) void trace.reveiller(true);
  setInterval(() => { if (!document.hidden) majMission(); }, 30_000);
  // Une fois par position, pas à chaque frémissement de la boussole.
  surGps(() => { if (gps.fix && gps.fix.temps !== vu) { vu = gps.fix.temps; majMission(); } });
 };
export const estRoute = (t: string, temps: number) => lireIntention(t, temps)?.type === 'route';
