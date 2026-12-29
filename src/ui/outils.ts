import { ageDe, famille } from '../lib/famille';
import { cap, direction, distance, fmtDistance, fmtPos, type Pos } from '../lib/geo';
import { demarrerGps, gps } from '../lib/gps';
import { eauParJour, inventaire, poids } from '../lib/inventaire';
import { croiser, demiTour, dureeMarche, EAU_HEURE, pente, relief, soleil, TERRAINS, type Terrain, type Visee } from '../lib/marche';
import { garderPoint, points } from '../lib/points';
import { eauDePluie } from '../lib/pluie';
import { pref, setPref } from '../lib/prefs';
import { rappel } from '../lib/rappel';
import { signaux } from '../lib/signaux';
import { trace } from '../lib/trace';
import { Brut, enJours, entete, html, ico, nb } from './html';

/** Outils qui se servent du cell lui-même : lampe, son, boussole, inclinaison, heure du soleil. */
interface Lien { redessiner: () => void; avis: (t: string) => void; dest: () => (Pos & { nom: string }) | null; aller: (h: string) => void }
let l: Lien;
export const brancherOutils = (x: Lien) => { l = x; };

const hm = (t: number) => { const d = new Date(t); return `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`; };
const min = (m: number) => (m < 60 ? `${Math.round(m)} min` : `${Math.floor(Math.round(m) / 60)} h ${String(Math.round(m) % 60).padStart(2, '0')}`);
const ligne = (h: string, t: string, s: string) => html`<li><a class="ligne" href="${h}"><span><b>${t}</b><small>${s}</small></span>${ico('suite')}</a></li>`;

export const boutonsSignaux = () => html`<div class="signaux">
    <button data-a="lampe" data-v="sos" aria-pressed="${signaux.lampe === 'sos'}">${ico('eclair')}Lampe SOS</button>
    <button data-a="sifflet" aria-pressed="${signaux.siffle}">${ico('son')}Sifflet</button>
    <button data-a="lampe" data-v="fixe" aria-pressed="${signaux.lampe === 'fixe'}">${ico('soleil')}Lampe</button></div>`;
export function vueOutils(sous?: string): Brut {
  if (sous === 'demi-tour') return vueDemiTour();
  if (sous === 'marche') return vueMarche();
  if (sous === 'visee') return vueVisee();
  if (sous === 'pente') return vuePente();
  if (sous === 'pluie') return vuePluie();
  const s = gps.fix && soleil(Date.now(), gps.fix);
  return html`${entete('Outils', true)}${boutonsSignaux()}
    <p class="note">Le sifflet donne trois coups, puis recommence. Monte le volume au maximum. Un vrai sifflet porte plus loin et ne vide pas la pile.</p>
    <ul class="liste">${ligne('#/outils/demi-tour', 'Demi-tour avant la noirceur', s ? `Aujourd’hui, noir à ${hm(s.noir)}` : 'L’heure limite pour revenir de jour')}
      ${ligne('#/outils/marche', 'Combien de temps à pied', 'Avec les enfants, les sacs et les montées')}
      ${ligne('#/outils/visee', 'Situer ce que je vois', 'Fumée, tour, lumière au loin, ou ma propre position sans GPS')}
      ${ligne('#/outils/pente', 'Mesurer une pente', 'Risque d’avalanche, terrain pour un abri')}
      ${ligne('#/outils/pluie', 'Eau de pluie', 'Combien de litres mon toit peut donner')}
      ${ligne('#/trajet', 'Revenir sur mes pas', 'Noter mon chemin en marchant')}</ul>`;
}

// ------------------------------------------------------------------ Demi-tour
interface Tour { depart: number; marge: number; avis?: number }
const leTour = (): Tour => {
  const t = pref<Tour | null>('demiTour', null), debut = trace.actif && trace.points[0]?.[0];
  return t && Date.now() - t.depart < 16 * 36e5 && new Date(t.depart).getDate() === new Date().getDate() ? t : { depart: debut || Date.now(), marge: 30 };
};
const champHeure = (t: number) => { const d = new Date(t); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
function resultatTour(t: Tour): Brut {
  if (!gps.fix) return html`<p class="note">Il me faut ta position, même approximative, pour savoir quand le soleil se couche.</p><button class="principal large" data-a="outils-gps">Me localiser</button>`;
  const s = soleil(t.depart, gps.fix);
  if (!s) return html`<p>Ici, le soleil ne se couche pas ou ne se lève pas aujourd’hui.</p>`;
  const h = demiTour(t.depart, s.noir, t.marge * 6e4), heures = html`<p class="note">Soleil couché à ${hm(s.coucher)}, noir à ${hm(s.noir)}.</p>`;
  if (t.depart >= s.noir - t.marge * 6e4) return html`<p class="alerte">C’est trop tard pour partir et revenir de jour. Prends une lampe, ou attends ${hm(s.aube)} demain.</p>${heures}`;
  return html`<section class="ici"><p>Fais demi-tour au plus tard à</p><p class="grand">${hm(h)}</p>${h < Date.now() ? html`<p class="alerte">${Date.now() > s.noir ? 'Il fait déjà noir. Reviens avec une lampe, ou arrête-toi pour la nuit.' : 'C’est passé. Reviens maintenant.'}</p>` : html`<p>Dans ${min((h - Date.now()) / 6e4)}</p>`}</section>${heures}
    ${h < Date.now() ? '' : t.avis === h ? html`<p>${signaux.avisPossible ? 'Ton cell t’avisera, parfois avec quelques minutes de retard.' : 'Garde l’app ouverte : l’avis sera ici.'}</p><button data-a="tour-annuler">Annuler l’avis</button>` : html`<button class="principal large" data-a="tour-avis">M’avertir à ${hm(h)}</button>`}`;
}
const vueDemiTour = () => { const t = leTour(); return html`${entete('Demi-tour', true)}<form id="demi-tour" class="deux"><label>Départ<input type="time" name="h" required value="${champHeure(t.depart)}"></label>
    <label>Marge<select name="marge">${[[0, 'Aucune'], [30, '30 minutes'], [60, '1 heure'], [90, '1 h 30']].map(([v, n]) => html`<option value="${v}" ${v === t.marge ? 'selected' : ''}>${n}</option>`)}</select></label></form><div id="tour">${resultatTour(t)}</div>
    <p class="note">Le calcul suppose un retour aussi long que l’aller. En forêt, sous les nuages ou en montagne, il fait noir plus tôt.</p>`; };
function lireTour(): Tour {
  const f = new FormData(document.querySelector<HTMLFormElement>('#demi-tour')!), [h, m] = String(f.get('h')).split(':').map(Number), d = new Date(); d.setHours(h || 0, m || 0, 0, 0);
  return { depart: d.getTime(), marge: +f.get('marge')! };
}
const garderTour = (t: Tour) => { setPref('demiTour', t); const e = document.querySelector('#tour'); if (e) e.innerHTML = resultatTour(t).s; };

// ------------------------------------------------------------------ Durée à pied
let montee: { cle: string; m: number } | null = null;
const plusLourd = () => Math.round(Math.max(0, ...inventaire.sacs().map((c) => inventaire.dans(c.id).reduce((s, a) => s + (poids(a) ?? 0), 0))));
function vueMarche(): Brut {
  const d = l.dest(), f = gps.fix, m = d && f ? distance(f, d) : 0, ages = famille.personnes.map((p) => ageDe(p)), cle = d && f ? `${fmtPos(d)} ${f.lat.toFixed(3)} ${f.lon.toFixed(3)}` : '';
  if (cle && montee?.cle !== cle) void relief(f!, d!).then((r) => { if (r) { montee = { cle, m: r.montee }; const e = document.querySelector<HTMLInputElement>('#marche [name=montee]'); if (e && !e.dataset.touche) { e.value = String(r.montee); majMarche(); } } });
  const x = { km: m ? Math.round((m * 1.3) / 100) / 10 : 5, montee: montee && montee.cle === cle ? montee.m : 0, kg: plusLourd() };
  return html`${entete('Combien de temps à pied', true)}
    ${d && f ? html`<p>Vers <b>${d.nom}</b>, ${fmtDistance(m)} en ligne droite. J’ai ajouté 30 % pour les détours.</p>` : html`<p class="note">Choisis une destination sur la carte pour remplir la distance et les montées toutes seules.</p>`}
    <form id="marche"><div class="deux"><label>Distance, en km<input name="km" inputmode="decimal" value="${String(x.km).replace('.', ',')}"></label><label>Montées, en mètres<input name="montee" inputmode="numeric" value="${x.montee}"></label></div>
      <label>Terrain<select name="terrain">${Object.entries(TERRAINS).map(([k, [n]]) => html`<option value="${k}">${n}</option>`)}</select></label>
      <div class="deux"><label>Âge du plus jeune<input name="jeune" inputmode="numeric" placeholder="Adultes" value="${ages.length && Math.min(...ages) < 12 ? Math.floor(Math.min(...ages)) : ''}"></label><label>Sac le plus lourd, en kg<input name="kg" inputmode="numeric" value="${x.kg || ''}" placeholder="0"></label></div></form>
    <div id="duree">${duree(x.km, x.montee, 'route', ages, x.kg)}</div>
    <p class="note">Estimation : règle de Naismith, avec un pas ralenti pour les enfants, les aînés et les sacs lourds, et 10 minutes de pause par heure. Un groupe marche au rythme du plus lent. Un enfant de moins de 5 ans devra souvent être porté.</p>`;
}
function duree(km: number, m: number, terrain: Terrain, ages: number[], kg: number): Brut {
  if (!(km > 0) || km > 500) return html`<p class="note">Écris une distance.</p>`;
  const r = dureeMarche({ km, montee: m, terrain, ages, kg }), t = r.marche + r.pauses, n = Math.max(1, famille.personnes.length), s = gps.fix && soleil(Date.now(), gps.fix), arrive = Date.now() + t * 6e4;
  const eau = Math.round((r.marche / 60) * EAU_HEURE * n * 2) / 2;
  return html`<section class="ici"><p class="grand">${min(t)}</p>${t > 480 ? html`<p class="alerte">Trop long pour une journée. Prévois ${Math.ceil(t / 420)} jours et un endroit où dormir.</p>` : s ? html`<p class="${arrive > s.noir || Date.now() < s.aube ? 'alerte' : ''}">En partant maintenant, tu arrives vers ${hm(arrive)}${Date.now() < s.aube ? ', et tu pars avant le jour' : arrive > s.noir ? `, après la noirceur (${hm(s.noir)})` : `, avant la noirceur (${hm(s.noir)})`}.</p>` : ''}
    <p>Eau à boire en marchant : ${String(eau).replace('.', ',')} L${n > 1 ? ` pour vous ${n}` : ''}.</p></section>`;
}
function majMarche() {
  const f = document.querySelector<HTMLFormElement>('#marche'); if (!f) return;
  const d = Object.fromEntries(new FormData(f)) as Record<string, string>, n = (x: string) => Number(x.trim().replace(',', '.')) || 0;
  document.querySelector('#duree')!.innerHTML = duree(n(d.km), Math.max(0, n(d.montee)), d.terrain as Terrain, [...famille.personnes.map((p) => ageDe(p)).filter((a) => a >= 12), ...(d.jeune.trim() ? [n(d.jeune)] : [])], Math.max(0, n(d.kg))).s;
}

// ------------------------------------------------------------------ Eau de pluie
interface MonToit { m2: number; place: number }
const monToit = () => pref<MonToit>('toit', { m2: 80, place: 0 });
let mm = 10;
const resultatPluie = (): Brut => {
  const t = monToit(); if (!(t.m2 > 0) || !(mm > 0)) return html`<p class="note">Écris la surface et la pluie.</p>`;
  const r = eauDePluie({ m2: t.m2, mm, place: t.place || undefined }), j = Math.floor(r.garde / eauParJour(inventaire.foyer()));
  if (!r.tombe) return html`<p class="note">Trop peu de pluie : tout sert à rincer le toit.</p>`;
  return html`<section class="ici"><p class="grand">${nb(r.garde)} L</p><p>${j ? `${enJours(j)} d’eau pour ta maison, une fois traitée.` : 'Moins d’un jour d’eau pour ta maison.'}</p>${r.perdu ? html`<p>${nb(r.perdu)} L déborderont, faute de contenants.</p>` : html`<p>Il te faut des contenants pour tout ça : ${Math.ceil(r.garde / 200)} ${r.garde > 200 ? 'barils' : 'baril'} de 200 L.</p>`}</section>
    <p>Laisse couler les ${nb(r.rincage)} premiers litres : ils lavent le toit.</p><button class="principal large" data-a="pluie-noter" data-v="${r.garde}">Ajouter ${nb(r.garde)} L à l’inventaire</button><p class="note">Ajoute seulement ce que tu as vraiment ramassé. L’eau sera notée « à traiter » et fixe à la maison.</p>`;
};
const vuePluie = () => { const t = monToit(); return html`${entete('Eau de pluie', true)}<form id="pluie"><div class="deux"><label>Toit vu d’en haut, en m²<input name="m2" inputmode="decimal" value="${nb(t.m2)}"></label><label>Pluie, en mm<input name="mm" inputmode="decimal" value="${nb(mm)}"></label></div>
    <label>Contenants vides, en litres<input name="place" inputmode="decimal" value="${t.place ? nb(t.place) : ''}" placeholder="Vide : assez pour tout"></label></form><div id="eau-toit">${resultatPluie()}</div>
    <p class="note">Longueur par largeur de la maison, sans compter la pente. Une bonne averse donne 5 à 15 mm. J’enlève 20 % pour les pertes.</p><a class="bouton" href="#/guide/eau-pluie">Comment la ramasser et la traiter</a>`; };
function lirePluie(f: HTMLFormElement) {
  const d = new FormData(f), n = (k: string) => Math.min(1e5, Math.max(0, Number(String(d.get(k)).replace(/[\s\u00a0]/g, '').replace(',', '.')) || 0));
  mm = Math.min(500, n('mm')); setPref('toit', { m2: n('m2'), place: n('place') }); document.querySelector('#eau-toit')!.innerHTML = resultatPluie().s;
}

// ------------------------------------------------------------------ Visées
let visees: Visee[] = [], sansGps = false;
const capMaintenant = () => gps.boussole;
const texteCap = () => { const c = capMaintenant(); return c === null ? 'Boussole absente. Bouge le cell en forme de 8, ou ce téléphone n’en a pas.' : `${Math.round(c)}° ${direction(c)}`; };
function vueVisee(): Brut {
  const n = visees.length, r = n === 2 ? croiser(visees[0], visees[1], sansGps) : null, choix = points.length >= 2;
  const f = gps.fix, bouge = n === 1 && !sansGps && f ? distance(visees[0].pos, f) : 0;
  return html`${entete('Situer ce que je vois', true)}
    ${choix && !n ? html`<div class="choix"><button data-a="visee-mode" data-v="" aria-pressed="${!sansGps}">Trouver un endroit au loin</button><button data-a="visee-mode" data-v="1" aria-pressed="${sansGps}">Me trouver sans GPS</button></div>` : ''}
    ${!r ? html`<p>${sansGps ? (n ? 'Vise maintenant un deuxième endroit connu, dans une autre direction.' : 'Vise un endroit que tu reconnais et qui est sur ta carte : clocher, montagne, tour.') : n ? 'Marche de côté, le plus loin possible, puis vise le même endroit.' : 'Tiens le cell à plat. Pointe le haut du cell vers l’endroit, puis note.'}</p>
      ${sansGps ? html`<label>Je vise<select id="vise">${points.filter((p) => !(n && visees[0].pos.lat === p.lat && visees[0].pos.lon === p.lon)).map((p) => html`<option value="${p.id}">${p.nom}</option>`)}</select></label>` : ''}
      <section class="ici"><p class="grand" id="cap-vise">${texteCap()}</p>${n && !sansGps ? html`<p id="bouge">Tu as bougé de ${fmtDistance(bouge)}</p>` : ''}</section>
      ${!sansGps && !f ? html`<button class="principal large" data-a="outils-gps">Me localiser d’abord</button>` : html`<button class="principal large" data-a="visee-noter">Noter la visée ${n + 1} sur 2</button>`}`
    : typeof r === 'string' ? html`<p class="alerte">${r === 'parallele' ? 'Les deux visées sont presque dans la même direction. Déplace-toi davantage, puis recommence.' : 'Les deux visées ne se croisent pas devant toi. Vérifie la boussole loin du métal, puis recommence.'}</p>`
    : html`<section class="ici"><p>${sansGps ? 'Tu es à peu près ici' : 'L’endroit est à peu près ici'}</p><p class="grand">${sansGps || !f ? fmtPos(r.pos) : `${fmtDistance(distance(f, r.pos))} au ${direction(cap(f, r.pos))}`}</p><p>À ${fmtDistance(r.marge)} près, si la boussole est bonne à 5°.</p></section>
      <button class="principal large" data-a="visee-carte">Mettre sur la carte</button>`}
    ${n ? html`<button class="discret" data-a="visee-mode" data-v="${sansGps ? 1 : ''}">Recommencer</button>` : ''}
    <p class="note">Éloigne-toi des autos, clôtures et aimants : ils faussent la boussole.${sansGps ? '' : ' Plus tu marches entre les deux visées, plus c’est précis.'}</p>`;
}

// ------------------------------------------------------------------ Pente
let angle: number | null = null, tPente = 0;
const textePente = () => (angle === null ? html`<p class="grand">…</p><p>Ce téléphone ne donne pas son inclinaison.</p>` : html`<p class="grand">${Math.round(angle)}°</p><p class="${angle >= 30 ? 'alerte' : ''}">${angle >= 45 ? 'Très raide. La neige s’y accumule moins, mais une chute est grave.' : angle >= 30 ? 'La plupart des avalanches partent entre 30 et 45 degrés. Avec de la neige : évite, et ne passe pas dessous.' : angle >= 20 ? 'Raide à pied. Avec de la neige, reste loin de ce qui est plus raide au-dessus.' : angle >= 6 ? 'Marchable. Trop penché pour dormir.' : 'Presque plat : bon pour un abri, si l’eau ne s’y ramasse pas.'}</p>`);
const vuePente = () => html`${entete('Mesurer une pente', true)}<p>Couche un bâton ou un ski sur la pente et pose le cell à plat dessus.</p><section class="ici" id="angle">${textePente()}</section>
    <p class="note">Sans formation en avalanche, contourne toute pente enneigée de plus de 25 degrés et ce qui se trouve dessous. Mesure depuis un endroit sûr.</p>`;
window.addEventListener('deviceorientation', (e) => { if (e.beta === null || e.gamma === null) return; angle = pente(e.beta, e.gamma); if (Date.now() - tPente < 250) return; tPente = Date.now(); const s = document.querySelector('#angle'); if (s) s.innerHTML = textePente().s; });

/** À chaque relevé du GPS ou de la boussole. */
export function majOutils() {
  const c = document.querySelector('#cap-vise'); if (c) c.textContent = texteCap();
  const b = document.querySelector('#bouge'); if (b && gps.fix && visees[0]) b.textContent = `Tu as bougé de ${fmtDistance(distance(visees[0].pos, gps.fix))}`;
}
/** En quittant la page : le GPS et les signaux ne doivent pas rester allumés sans qu'on le voie. */
export const quitterOutils = () => { signaux.arreter(); };
export const saisieOutils = (e: HTMLInputElement) => { const p = e.closest<HTMLFormElement>('#pluie'); if (p) return lirePluie(p); if (e.closest('#marche')) { e.dataset.touche = '1'; majMarche(); } else if (e.closest('#demi-tour')) garderTour(lireTour()); };

export const ACTIONS_OUTILS: Record<string, (v: string) => unknown> = {
  lampe: async (v) => { const m = v as 'fixe' | 'sos'; await signaux.allumer(signaux.lampe === m ? 'non' : m); l.redessiner(); },
  sifflet: () => { signaux.siffler(!signaux.siffle); l.redessiner(); },
  'outils-gps': async () => { await demarrerGps(); if (gps.erreur) l.avis(gps.erreur); else if (!gps.fix) l.avis('Recherche du signal GPS…'); l.redessiner(); },
  'tour-avis': async () => {
    const t = lireTour(), s = soleil(t.depart, gps.fix!)!, h = demiTour(t.depart, s.noir, t.marge * 6e4);
    if (!(await rappel.permettre())) { l.avis('Les avis sont bloqués. Permets-les dans les réglages Android de Survie.'); return; }
    await signaux.aviser(Math.round(h), 'Fais demi-tour maintenant', `Il fera noir à ${hm(s.noir)}. Le retour est aussi long que l’aller.`); garderTour({ ...t, avis: h });
  },
  'tour-annuler': async () => { await signaux.aviser(0); garderTour(lireTour()); },
  'pluie-noter': (v) => {
    const a = inventaire.articles.find((x) => x.type === 'eau' && x.nom === 'Eau de pluie' && x.eau === 'traiter' && !x.format);
    if (a) inventaire.changer(a.id, +v); else inventaire.enregistrer({ type: 'eau', nom: 'Eau de pluie', qte: +v, eau: 'traiter', emporte: 0, dans: 'maison' });
    l.avis('Ajouté à l’inventaire, à traiter avant de boire.'); l.aller('#/inventaire');
  },
  'visee-mode': async (v) => { visees = []; sansGps = !!v; l.redessiner(); },
  'visee-noter': () => {
    const c = capMaintenant(); if (c === null) { l.avis('Pas de boussole pour l’instant. Bouge le cell en forme de 8.'); return; }
    const p = sansGps ? points.find((x) => x.id === document.querySelector<HTMLSelectElement>('#vise')?.value) : gps.fix; if (!p) return;
    if (!sansGps && Date.now() - gps.fix!.temps > 60_000) { void demarrerGps(); l.avis('Ta position est vieille. Attends quelques secondes le signal GPS.'); return; }
    if (!sansGps && visees[0] && distance(visees[0].pos, p) < 50) { l.avis('Marche encore : il faut au moins 50 m entre les deux visées, et bien plus si l’endroit est loin.'); return; }
    // Le GPS reste allumé pendant qu'on marche vers la deuxième visée.
    if (!sansGps && !visees.length) void demarrerGps();
    visees = [...visees, { pos: { lat: p.lat, lon: p.lon }, cap: c }]; navigator.vibrate?.(40); l.redessiner();
  },
  'visee-carte': async () => { const r = croiser(visees[0], visees[1], sansGps); if (typeof r === 'string') return; await garderPoint({ id: crypto.randomUUID(), nom: `${sansGps ? 'Moi' : 'Visée'}, ${hm(Date.now())}`, genre: 'autre', ...r.pos, temps: Date.now() }); visees = []; l.aller(`#/carte/voir/${r.pos.lat},${r.pos.lon}`); },
};
