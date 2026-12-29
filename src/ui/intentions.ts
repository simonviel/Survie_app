import { mission, MISSIONS, type Mission } from '../content/missions';
import { direction, cap, distance, extrairePosition, fmtDistance, fmtPos, type Pos } from '../lib/geo';
import { gps } from '../lib/gps';
import { active, arrivee, enRetardRetour, viennent, idIntention, intentions, JOURS_MAX, numeroAvis, quand, texteIntention, estReponse, texteSuite, type Intention, type Lu, type Suite, type Vue } from '../lib/intention';
import { points } from '../lib/points';
import { MAX_GENS } from '../lib/position';
import type { EtatMsg, Radio } from '../lib/radio';
import { rappel } from '../lib/rappel';
import { signaux } from '../lib/signaux';
import { bluetooth } from '../lib/web';
import { Brut, entete, html, ico } from './html';

/** Annoncer où je vais, pour quoi et quand; et suivre ce que les autres annoncent. */
interface Lien { radio: Radio; avis: (t: string) => void; aller: (h: string) => void; feuille: (c: Brut) => void; confirmer: (e: HTMLElement) => boolean; itineraire: (p: Pos, nom?: string) => Brut; /** Partir, ou répondre à une demande d'ETA. */ enRoute: (v: Vue) => Brut }
let l: Lien;
export const brancherIntentions = (x: Lien) => { l = x; };
const MIN = 6e4, H = 36e5;
export const symbole = (m: Mission) => new Brut(`<svg class="picto" viewBox="0 0 48 48" aria-hidden="true">${mission(m).svg}</svg>`);
export const lesIntentions = () => intentions(l.radio.messages);
export const actives = () => lesIntentions().filter((v) => active(v)).sort((a, b) => a.debut - b.debut);

export const heure = (t: number) => { const d = new Date(t), m = d.getMinutes(); return `${d.getHours()} h${m ? ` ${String(m).padStart(2, '0')}` : ''}`; };
/** « demain, entre 17 h et 19 h » : le jour en mots, plus sûr qu'un chiffre. */
const jour = (t: number) => { const d = Math.round((new Date(t).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5); return d === 0 ? 'aujourd’hui' : d === 1 ? 'demain' : d === -1 ? 'hier' : new Date(t).toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' }); };
export const moment = (i: Intention) => `${jour(i.debut)}, ${quand(i).replace(/^le \d+ /, '')}`;
export const quoi = (i: Intention) => `${mission(i.m).mot}${i.nom ? ` : ${i.nom}` : ''}`;
const etatDe = (v: Vue) => (v.suite === 'De retour' ? `${v.moi ? 'Tu es de retour, dit' : 'De retour, dit'} à ${heure(v.suiteLe)}` : v.suite === 'Annulé' ? 'Annulé' : v.rentre && !enRetardRetour(v) ? `${v.moi ? 'Tu as annulé et tu rentres, dit' : 'A annulé et rentre, dit'} à ${heure(v.rentre)}` : enRetardRetour(v) ? `Retour prévu ${jour(v.retour!)} à ${heure(v.retour!)}, et pas de nouvelles` : Date.now() >= v.debut ? 'En cours' : '');

export const nomFil = (fil: string) => l.radio.contacts.find((c) => l.radio.filContact(c) === fil)?.nom ?? 'Contact retiré';
const leJour = (t: number, debut: number) => (new Date(t).getDate() === new Date(debut).getDate() ? `à ${heure(t)}` : `${jour(t)} à ${heure(t)}`);
/** Heure proposée pour rejoindre : le début, ou dans une demi-heure si c'est commencé. */
const proposee = (v: Vue) => (v.debut > Date.now() ? v.debut : Math.ceil((Date.now() + 30 * MIN) / (15 * MIN)) * 15 * MIN);
function maReponse(v: Vue): Brut {
  const r = v.reponse, t = proposee(v), pas = r && (r.etat === 'echec' || r.etat === 'sans-reponse');
  const dit = !r ? html`${v.jaiVu ? html`<p class="note">Tu as répondu « Vu ».</p>` : ''}`
    : r.perime ? html`<p class="alerte">Ça a changé depuis ta réponse. ${r.quand ? 'Viens-tu encore?' : 'Peux-tu venir, maintenant?'}</p>`
    : html`<p><b>${r.quand ? `Tu viens ${leJour(r.quand, v.debut)}.` : 'Tu ne viens pas.'}</b> <span class="${pas ? 'alerte' : 'note'}">${r.quand && v.attendu ? `${v.de} t’attend.` : r.quand && r.etat === 'recu-par' ? `Rendu à sa radio, mais ${v.de} n’a pas encore confirmé.` : `${LIVRE[r.etat]}.`}</span></p>${pas ? html`<button class="large" data-a="intention-reponse-renvoyer" data-v="${v.cle}">${ico('envoyer')}Renvoyer ma réponse</button>` : ''}`;
  const choix = html`${r && !r.perime && r.quand ? '' : html`<button class="principal large" data-a="intention-vient" data-v="${t}|${v.cle}">Je viens, ${leJour(t, v.debut)}</button>`}
    <details class="autre-heure"><summary>Je viens à une autre heure</summary><form id="rejoindre" data-cle="${v.cle}"><label>J’arrive à<input type="time" name="h" required value="${champHeure(r?.quand ?? t)}"></label><button class="principal">Envoyer</button></form></details>
    <div class="deux">${r && !r.perime && !r.quand ? '' : html`<button data-a="intention-suite" data-v="Je ne viens pas|${v.cle}">Je ne viens pas</button>`}${v.jaiVu ? '' : html`<button data-a="intention-suite" data-v="Vu|${v.cle}">Vu, sans plus</button>`}</div>`;
  return html`${dit}${choix}`;
}
export const LIVRE: Record<EtatMsg, string> = { envoi: 'Envoi…', envoye: 'Envoyé, pas encore confirmé', 'recu-par': 'Rendu à sa radio', 'sans-reponse': 'Pas rendu : radio hors de portée ou éteinte', echec: 'Pas parti : ta radio n’est pas connectée', entrant: '' };
export function feuilleIntention(cle: string) {
  const v = lesIntentions().find((x) => x.cle === cle); if (!v) { l.avis('Cette intention n’est plus sur ce cell.'); return; }
  const f = gps.fix, e = etatDe(v), rate = v.envois.some((x) => x.etat === 'echec' || x.etat === 'sans-reponse');
  l.feuille(html`<div data-intention="${cle}"><div class="mission-tete"><i class="plaque">${symbole(v.m)}</i><span><small>${v.moi ? 'Moi' : v.de}</small><h2>${quoi(v)}</h2></span></div>
    <p><b>${moment(v)[0].toUpperCase()}${moment(v).slice(1)}</b>${v.retour ? html`<br>Retour prévu ${jour(v.retour)} à ${heure(v.retour)}` : ''}</p>${e ? html`<p class="${!v.suite && enRetardRetour(v) ? 'alerte' : 'note'}">${e}.${!v.suite && enRetardRetour(v) && !v.moi ? ' C’est souvent une radio hors de portée : écris-lui avant de conclure.' : ''}</p>` : ''}
    <p class="note">${fmtPos(v.pos)}${f ? ` : ${fmtDistance(distance(f, v.pos))} au ${direction(cap(f, v.pos))}` : ''}</p>
    ${v.suite ? '' : l.enRoute(v)}${v.moi ? html`<ul class="liste">${v.envois.map((x) => html`<li><span class="ligne"><span><b>${nomFil(x.fil)}${x.reponse && !x.annule ? (x.reponse.perime ? ' : à redemander' : x.reponse.quand ? ` : vient ${leJour(x.reponse.quand, v.debut)}` : ' : ne vient pas') : ''}</b><small class="${x.etat === 'echec' || x.etat === 'sans-reponse' ? 'alerte' : ''}">${x.annule && !v.suite ? 'Retiré de la liste. ' : ''}${x.reponse?.perime ? 'Sa réponse date d’avant ton changement' : x.attendu ? (x.etat === 'recu-par' ? 'Sait que tu l’attends' : `« Je t’attends » : ${LIVRE[x.etat].toLowerCase()}`) : x.reponse ? 'Sa réponse est arrivée' : x.vu ? 'A répondu « Vu »' : LIVRE[x.etat]}</small></span></span>${!v.suite && x.reponse?.quand && !x.reponse.perime && !x.attendu && !x.annule ? html`<button data-a="intention-attends" data-v="${x.fil}|${v.id}">Je t’attends</button>` : ''}</li>`)}</ul>
      ${rate ? html`<button class="large" data-a="intention-renvoyer" data-v="${cle}">${ico('envoyer')}Renvoyer à qui ne l’a pas</button>` : ''}
      ${v.suite ? '' : html`<button class="principal large" data-a="intention-suite" data-v="De retour|${cle}">Je suis de retour</button><div class="deux"><a class="bouton" href="#/intention/modifier/${encodeURIComponent(cle)}">Modifier</a><button data-a="intention-suite" data-v="Annulé|${cle}">Annuler</button></div>`}`
      : html`${v.suite || v.rentre ? '' : maReponse(v)}<a class="bouton large" href="#/messages/loin/${encodeURIComponent(v.fil)}">Écrire à ${v.de}</a>`}
    ${l.itineraire(v.pos, quoi(v))}</div>`);
}
/** Garde la feuille à jour quand un accusé ou une réponse arrive. */
export function majFeuille() { const e = document.querySelector<HTMLElement>('#feuille [data-intention]'); if (e && !e.querySelector('[data-sur], details[open]')) feuilleIntention(e.dataset.intention!); }

const avecQui = (v: Vue) => (v.moi ? viennent(v).map((e) => `${nomFil(e.fil)} vient ${leJour(e.reponse!.quand!, v.debut)}`).join(', ') : v.reponse?.quand && !v.reponse.perime ? `Tu viens ${leJour(v.reponse.quand, v.debut)}` : '');
export function listeIntentions(): Brut {
  const a = actives().sort((x, y) => +enRetardRetour(y) - +enRetardRetour(x));
  return html`${a.length ? html`<h2>Qui va où</h2><ul class="liste">${a.map((v) => html`<li><a class="ligne mission-ligne" href="#/carte/intention/${encodeURIComponent(v.cle)}"><i class="plaque">${symbole(v.m)}</i><span><b>${v.moi ? 'Moi' : v.de} : ${quoi(v)}</b><small>${moment(v)}</small>${avecQui(v) ? html`<small>${avecQui(v)}</small>` : ''}${etatDe(v) ? html`<small class="${enRetardRetour(v) ? 'alerte' : ''}">${etatDe(v)}</small>` : ''}</span></a></li>`)}</ul>` : ''}`;
}

const DEUX = (n: number) => String(n).padStart(2, '0'), champJour = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${DEUX(d.getMonth() + 1)}-${DEUX(d.getDate())}`; }, champHeure = (t: number) => { const d = new Date(t); return `${DEUX(d.getHours())}:${DEUX(d.getMinutes())}`; };
let id = '';
export function vueIntention(a?: string, b?: string): Brut {
  const titre = 'Annoncer où je vais';
  if (!bluetooth) return html`${entete(titre, true)}<p>L’annonce passe par une radio MeshCore en Bluetooth, et Safari ne donne pas accès au Bluetooth.</p>`;
  const gens = l.radio.contacts.filter((c) => c.type === 1);
  if (!gens.length) return html`${entete(titre, true)}<p>Il te faut une radio MeshCore jumelée, et au moins une personne dans ses contacts. Elle doit avoir sa propre radio.</p><a class="bouton principal" href="#/messages">Aller à Messages</a>`;
  const v = a === 'modifier' ? lesIntentions().find((x) => x.cle === b && x.moi) : undefined, pos = v?.pos ?? (a ? extrairePosition(a) : null);
  if (!pos) return html`${entete(titre, true)}<p>À quel endroit?</p><a class="bouton principal large" href="#/carte/annoncer">${ico('carte')}Le montrer sur la carte</a>
    ${points.length ? html`<h2>Mes points</h2><ul class="liste">${points.map((p) => html`<li><a class="ligne" href="#/intention/${p.lat.toFixed(5)},${p.lon.toFixed(5)}/${encodeURIComponent(p.nom)}"><b>${p.nom}</b>${ico('suite')}</a></li>`)}</ul>` : ''}`;
  id = v?.id ?? idIntention();
  const base = new Date(); base.setMinutes(0, 0, 0); base.setHours(base.getHours() + 1);
  const debut = v?.debut ?? base.getTime(), choisis = new Set(v?.envois.filter((e) => !e.annule).map((e) => e.fil));
  return html`${entete(v ? 'Modifier' : titre, true)}<form id="intention" data-lat="${pos.lat}" data-lon="${pos.lon}">
    <fieldset class="missions"><legend>Pour quoi faire</legend>${MISSIONS.map((m) => html`<label class="mission"><input type="radio" name="m" value="${m.id}" ${m.id === (v?.m ?? 'rendre') ? 'checked' : ''}><i class="plaque">${symbole(m.id)}</i><b>${m.mot}</b></label>`)}</fieldset>
    <label>Endroit<input name="nom" maxlength="30" autocomplete="off" value="${v?.nom ?? (a === 'modifier' ? '' : b ?? '')}" placeholder="École du village"></label>
    <label>Jour<input type="date" name="jour" required value="${champJour(debut)}" min="${champJour(Date.now())}" max="${champJour(Date.now() + JOURS_MAX * 864e5)}"></label>
    <div class="deux"><label>À partir de<input type="time" name="debut" required value="${champHeure(debut)}"></label><label>Jusqu’à (facultatif)<input type="time" name="fin" value="${v?.fin ? champHeure(v.fin) : ''}"></label></div>
    <label>De retour avant (facultatif)<input type="time" name="retour" value="${v?.retour ? champHeure(v.retour) : ''}"></label><p class="note">Avec une heure de retour, leur cell les avertit si tu n’as pas dit « Je suis de retour » une heure après.</p>
    <fieldset><legend>À qui, ${MAX_GENS} personnes au plus</legend>${gens.map((c) => html`<label class="case"><input type="checkbox" name="a" value="${l.radio.filContact(c)}" ${choisis.has(l.radio.filContact(c)) || gens.length === 1 ? 'checked' : ''}><span>${c.nom}</span></label>`)}</fieldset>
    <p class="note">Le message envoyé, lisible aussi dans l’app MeshCore :</p><p id="intention-texte" class="message-brut"></p>
    <button class="principal large">Envoyer</button></form>`;
}
/** Une heure de fin ou de retour plus petite que la précédente tombe le lendemain. */
export function lireForme(d: Record<string, string>, pos: Pos, ident: string): Intention {
  const a = (h: string, apres: number) => { const [x, y] = h.split(':').map(Number), t = new Date(apres); t.setHours(x, y, 0, 0); if (t.getTime() <= apres) t.setDate(t.getDate() + 1); return t.getTime(); };
  const [an, mois, j] = d.jour.split('-').map(Number), [h, m] = d.debut.split(':').map(Number), debut = new Date(an, mois - 1, j, h, m).getTime(), fin = d.fin ? a(d.fin, debut) : null;
  return { id: ident, m: d.m as Mission, nom: d.nom.replace(/[#\s]+/g, ' ').trim(), pos, debut, fin, retour: d.retour ? a(d.retour, fin ?? debut) : null };
}
const forme = () => document.querySelector<HTMLFormElement>('form#intention');
const depuis = (f: HTMLFormElement) => lireForme(Object.fromEntries(new FormData(f)) as Record<string, string>, { lat: +f.dataset.lat!, lon: +f.dataset.lon! }, id);
export function apercu() { const f = forme(), s = document.querySelector('#intention-texte'); if (f && s) { const d = new FormData(f); s.textContent = d.get('jour') && d.get('debut') ? texteIntention(depuis(f)) : ''; } }
document.addEventListener('input', (e) => { if ((e.target as Element).closest?.('form#intention')) apercu(); });

export async function saisieIntention(f: HTMLFormElement) {
  const i = depuis(f), fils = new FormData(f).getAll('a') as string[], cle = `moi|${i.id}`, avant = lesIntentions().find((v) => v.cle === cle);
  if (!fils.length || fils.length > MAX_GENS) { l.avis(fils.length ? `Choisis ${MAX_GENS} personnes au plus : le réseau radio est lent et partagé.` : 'Choisis au moins une personne.'); return; }
  if ((i.fin ?? i.debut + H) < Date.now()) { l.avis('Ce moment est déjà passé. Vérifie le jour et l’heure.'); return; }
  if (i.debut > Date.now() + (JOURS_MAX + 1) * 864e5) { l.avis(`${JOURS_MAX} jours d’avance au plus.`); return; }
  await rappel.permettre();
  void signaux.aviser(i.retour ?? 0, 'Es-tu de retour?', `${quoi(i)}. Dis-le dans Survie, sinon tes proches seront avertis.`, numeroAvis(cle));
  // Qui n'est plus choisi doit l'apprendre, sinon le point resterait sur sa carte.
  const retires = (avant?.envois ?? []).filter((e) => !e.annule).map((e) => e.fil).filter((x) => !fils.includes(x));
  const envois = [...retires.map((x) => l.radio.envoyer(x, texteSuite('Annulé', i))), ...fils.map((x) => l.radio.envoyer(x, texteIntention(i)))];
  l.aller(`#/carte/intention/${encodeURIComponent(cle)}`);
  await Promise.all(envois);
}
export async function partir(fil: string, texte: string) { const m = await l.radio.envoyer(fil, texte); if (m.etat === 'echec') l.avis('Pas parti : ta radio n’est pas connectée.'); }
const repondre = (v: Vue, s: Suite, t?: number) => partir(v.fil, texteSuite(s, v, t));
export async function saisieRejoindre(f: HTMLFormElement) {
  const v = lesIntentions().find((x) => x.cle === f.dataset.cle); if (!v) return;
  const t = arrivee(v.debut, String(new FormData(f).get('h')));
  if (t < Date.now() - 5 * MIN) { l.avis('Cette heure est déjà passée.'); return; }
  f.closest('details')!.open = false;
  await repondre(v, 'Je viens', t);
}
export const ACTIONS_INTENTIONS: Record<string, (v: string, e: HTMLElement) => void | Promise<void>> = {
  'intention-suite': async (x, e) => {
    const [s, ...r] = x.split('|') as [Suite, ...string[]], v = lesIntentions().find((y) => y.cle === r.join('|')); if (!v || (s === 'Annulé' && !l.confirmer(e))) return;
    delete e.dataset.sur;
    if (s === 'Vu' || s === 'Je ne viens pas') return repondre(v, s);
    void signaux.aviser(0, '', '', numeroAvis(v.cle));
    l.avis('Je le dis à tes proches.');
    await Promise.all(v.envois.filter((y) => !y.annule).map((y) => l.radio.envoyer(y.fil, texteSuite(s, v))));
  },
  'intention-vient': async (x) => { const [t, ...r] = x.split('|'), v = lesIntentions().find((y) => y.cle === r.join('|')); if (v) await repondre(v, 'Je viens', +t); },
  'intention-attends': async (x) => { const [fil, i] = x.split('|'), v = lesIntentions().find((y) => y.cle === `moi|${i}`); if (v) await partir(fil, texteSuite('Je t’attends', v)); },
  'intention-reponse-renvoyer': async (cle) => { const v = lesIntentions().find((y) => y.cle === cle); if (v?.reponse) await l.radio.renvoyer(v.reponse.msg); },
  'intention-renvoyer': async (cle) => { const v = lesIntentions().find((y) => y.cle === cle); for (const x of v?.envois ?? []) if (x.etat === 'echec' || x.etat === 'sans-reponse') await l.radio.renvoyer(x.msg); },
};
function surRoute(fil: string, de: string, x: Lu & { type: 'route' }) {
  const v = lesIntentions().find((y) => y.id === x.id && (y.moi ? y.envois.some((e) => e.fil === fil) : y.fil === fil)); if (!v) return;
  const t = x.quoi === 'question' ? `${de} demande ton ETA` : x.quoi === 'place' ? `${de} est sur place` : `${de} arrive à ${heure(x.quand)}`;
  // La question s'affiche elle-même, avec ses réponses : un avis par-dessus la cacherait.
  if (x.quoi !== 'question' || document.activeElement?.closest('form')) l.avis(`${t} : ${quoi(v)}`);
  navigator.vibrate?.(x.quoi === 'question' ? [200, 100, 200] : 150);
  void signaux.aviser(Date.now() - 1000, t, x.quoi === 'question' ? `${quoi(v)}. Ouvre Survie pour répondre en un toucher.` : `${quoi(v)}.`, numeroAvis(`route|${v.cle}|${fil}`));
}
/** Un message d'intention vient d'arriver. Ils sont rares : chacun donne un avis, et l'heure de retour en prépare un autre. */
export function surIntention(fil: string, de: string, x: Lu) {
  if (x.type === 'route') return surRoute(fil, de, x);
  if (x.type === 'pas') {
    // Une position de plus ne dérange pas; quelqu'un qui n'avance plus, oui.
    if (x.arret) { l.avis(`${de} n’avance plus depuis ${x.arret} min.`); void signaux.aviser(Date.now() - 1000, `${de} n’avance plus`, `Même endroit depuis ${x.arret} min, relevé à ${heure(x.quand)}.`, numeroAvis(`arret|${fil}`)); }
    return;
  }
  const reponse = x.type === 'suite' && estReponse(x.suite), cle = reponse ? `moi|${x.id}` : `${fil}|${x.id}`, v = lesIntentions().find((y) => y.cle === cle); if (!v) return;
  const titre = x.type === 'plan' ? `${de} : ${quoi(v)}` : x.suite === 'Vu' ? `${de} a vu : ${quoi(v)}` : x.suite === 'Je viens' ? `${de} vient ${leJour(x.quand!, v.debut)} : ${quoi(v)}` : x.suite === 'Je ne viens pas' ? `${de} ne vient pas : ${quoi(v)}` : x.suite === 'Je t’attends' ? `${de} t’attend : ${quoi(v)}` : x.suite === 'J’annule, je rentre' ? `${de} annule et rentre : ${quoi(v)}` : `${de} : ${x.suite === 'De retour' ? 'de retour' : 'annulé'}, ${quoi(v)}`;
  l.avis(titre);
  if (x.type === 'suite' && x.suite === 'Vu') return;
  if (reponse || (x.type === 'suite' && x.suite === 'Je t’attends')) { void signaux.aviser(Date.now() - 1000, titre, reponse && x.suite === 'Je viens' ? 'Confirme-lui que tu l’attends, dans Mes proches.' : 'Reçu par MeshCore.', numeroAvis(`${cle}|${fil}`)); return; }
  const venait = !!v.reponse?.quand;
  void signaux.aviser(Date.now() - 1000, titre, x.type === 'plan' ? `${moment(v)}. ${v.reponse?.perime ? 'Ça a changé : réponds de nouveau.' : 'Ouvre Mes proches.'}` : x.suite !== 'De retour' && venait ? 'Tu avais dit que tu venais : n’y va pas pour rien.' : 'Reçu par MeshCore.', numeroAvis(cle));
  // Annulé en chemin, le retour reste à surveiller.
  if (x.type === 'suite' && x.suite === 'J’annule, je rentre') return;
  const alarme = v.retour ? v.retour + H + 5 * MIN : 0;
  void signaux.aviser(x.type === 'plan' && alarme > Date.now() ? alarme : 0, `${de} devait être de retour à ${v.retour ? heure(v.retour) : ''}`, `${quoi(v)}. Aucune nouvelle reçue. Écris-lui avant de conclure.`, numeroAvis(cle) + 1_000_000);
}
/** Ce que la carte montre. */
export const marquesIntentions = () => { const a = actives(); return a.map((v) => ({ cle: v.cle, pos: v.pos, svg: symbole(v.m).s, nom: `${v.moi ? 'Moi' : v.de}, ${mission(v.m).mot.toLowerCase()}`, quand: `${jour(v.debut)} ${heure(v.debut)}`, avec: v.moi ? viennent(v).map((e) => nomFil(e.fil)) : v.reponse?.quand && !v.reponse.perime ? ['moi'] : [], retard: enRetardRetour(v) })); };
