import { inventaire } from '../lib/inventaire';
import { bidons, chercherAuto, depuisBanque, distanceAvec, HIVER, lireBanque, moteur, plein, vehicules, voyage, type Energie, type Trouve, type Vehicule } from '../lib/vehicules';
import { Brut, entete, html, ico } from './html';

/** Mes véhicules : ce qu'ils consomment, ce qu'il y a dans le réservoir, et jusqu'où ça mène. */
interface Lien { avis: (t: string) => void; feuille: (c: Brut) => void; fermer: () => void; confirmer: (e: HTMLElement) => boolean; redessiner: () => void; froid: () => boolean; ilYA: (t: number) => string }
let l: Lien;
export const brancherVehicules = (x: Lien) => { l = x; };
const nb = (n: number, d = 1) => n.toLocaleString('fr-CA', { maximumFractionDigits: d }), km = (n: number) => `${nb(Math.floor(n / 5) * 5)} km`;
const unite = (v: Pick<Vehicule, 'energie'>) => (v.energie === 'electrique' ? 'kWh' : 'L');
const ENERGIES: [Energie, string][] = [['ordinaire', 'Ordinaire'], ['super', 'Super'], ['diesel', 'Diesel'], ['electrique', 'Électrique']];
const NIVEAUX: [number, string][] = [[0.125, 'Presque vide'], [0.25, '¼'], [0.5, '½'], [0.75, '¾'], [1, 'Plein']];
const enBidons = (v: Vehicule) => bidons(inventaire.articles, v.energie);
let trajetKm = '';

function fiche(v: Vehicule): Brut {
  const froid = l.froid(), b = enBidons(v), p = plein(v, froid), a = v.reservoir && v.niveau !== undefined ? v.reservoir * v.niveau : null, el = v.energie === 'electrique';
  const total = a === null ? null : distanceAvec(v, a + b, froid);
  return html`<section class="chrono vehicule"><div class="chrono-haut"><h2>${v.nom}</h2><button data-a="vehicule" data-v="${v.id}">Modifier</button></div>
    ${total !== null ? html`<p class="grand">${km(total)}</p><p>avec ${nb(a!, 0)} ${unite(v)} dans ${el ? 'la batterie' : 'le réservoir'}${b ? ` et ${nb(b)} L en bidons` : ''}${froid ? ', par temps froid' : ''}</p>` : html`<p>${v.reservoir ? `Dis combien il ${el ? 'reste dans la batterie' : 'y a dans le réservoir'}.` : `Il manque la taille ${el ? 'de la batterie' : 'du réservoir'} : elle est dans le manuel de l’auto.`}</p>`}
    ${v.reservoir ? html`<div class="etas niveaux" role="group" aria-label="Niveau">${NIVEAUX.map(([n, t]) => html`<button data-a="vehicule-niveau" data-v="${v.id}>${n}" aria-pressed="${v.niveau === n}">${t}</button>`)}</div>${v.note ? html`<small class="${Date.now() - v.note > 7 * 864e5 ? 'alerte' : ''}">Noté ${l.ilYA(v.note)}</small>` : ''}` : html`<button class="large" data-a="vehicule" data-v="${v.id}">Écrire la taille ${el ? 'de la batterie' : 'du réservoir'}</button>`}
    <p class="note">${p ? `Un plein : ${km(plein(v, false)!)} l’été, ${km(plein(v, true)!)} l’hiver. ` : ''}${nb(v.ete)} ${unite(v)} aux 100 km l’été, ${nb(v.hiver)} l’hiver.${v.energie === 'super' ? ' Essence super.' : v.energie === 'diesel' ? ' Diesel.' : ''}${v.branche ? ` Branchée, elle fait d’abord environ ${v.branche} km sans essence, non comptés dans le premier chiffre.` : ''}</p></section>`;
}
function resultatVoyage(): Brut {
  const v = vehicules.choisi(), n = Number(trajetKm.replace(',', '.').replace(/\s/g, '')); if (!v || !n || !Number.isFinite(n)) return html``;
  return html`${[false, true].map((f) => { const x = voyage(v, n, f, enBidons(v)); return html`<li><span>${f ? 'Hiver' : 'Été'}</span><b>${nb(Math.ceil(x.faut), 0)} ${unite(v)}</b><small class="${x.manque ? 'alerte' : ''}">${texteManque(v, x)}</small></li>`; })}`;
}
function texteManque(v: Vehicule, x: ReturnType<typeof voyage>): string {
  if (x.manque === null) return x.pleins !== null ? `${nb(x.pleins)} ${x.pleins >= 2 ? 'pleins' : 'plein'}. Note le niveau pour savoir ce qui manque.` : '';
  return x.manque > 0 ? `Il manque ${nb(Math.ceil(x.manque), 0)} ${unite(v)}${v.energie === 'electrique' ? ' : prévois une recharge' : ''}` : `Ça passe, il en resterait ${nb(Math.floor(x.a! + enBidons(v) - x.faut), 0)} ${unite(v)}`;
}
/** Sous un trajet calculé : est-ce que l'essence suffit? */
export function essencePour(metres: number): Brut {
  const v = vehicules.choisi(); if (!v) return html`<p class="note"><a href="#/vehicules">Ajoute ton auto pour savoir si l’essence suffit.</a></p>`;
  const x = voyage(v, metres / 1000, l.froid(), enBidons(v));
  return html`<p class="${x.manque ? 'alerte' : 'note'}"><a href="#/vehicules">${v.nom}</a> : ${nb(Math.ceil(x.faut), 0)} ${unite(v)}${l.froid() ? ' au froid' : ''}. ${texteManque(v, x)}</p>`;
}
export function vueVehicules(): Brut {
  const li = vehicules.liste, c = vehicules.choisi();
  return html`${entete('Mes véhicules', true)}${li.length ? '' : html`<p>Écris ton auto et son année : l’app met sa consommation, et tu peux tout corriger.</p>`}
    ${li.map(fiche)}<button class="large ${li.length ? '' : 'principal'}" data-a="vehicule-nouveau">Ajouter un véhicule</button>
    ${c ? html`<section class="chrono"><h2>Pour un voyage</h2>${li.length > 1 ? html`<div class="choix" role="group" aria-label="Avec quel véhicule">${li.map((v) => html`<button data-a="vehicule-choisir" data-v="${v.id}" aria-pressed="${v.id === c.id}">${v.nom}</button>`)}</div>` : ''}<label>Kilomètres à faire<input id="voyage-km" inputmode="decimal" autocomplete="off" value="${trajetKm}" placeholder="637"></label><ul class="jauges voyage" id="voyage">${resultatVoyage()}</ul></section>` : ''}
    <p class="note">Cotes officielles de Ressources naturelles Canada, de 1995 à 2027. L’hiver est une estimation : 20 % de plus pour l’essence, 45 % pour une hybride, 64 % pour une électrique qui chauffe, d’après des essais à −7 °C de l’agence américaine EPA. La neige, un toit chargé ou une remorque en demandent davantage. Garde une réserve.</p>`;
}

// ------------------------------------------------------------------ Ajouter et corriger
const ligneTrouve = (t: Trouve, i: number, an: number | null) => html`<li><button class="ligne" data-a="vehicule-prendre" data-v="${i}"><span><b>${t.modele.startsWith(t.marque) ? '' : `${t.marque} `}${t.modele}${an ? ` ${an}` : ''}</b><small>${moteur(t.l)}, ${nb(t.l[7])} ${t.l[2] === 'B' ? 'kWh' : 'L'} aux 100 km</small></span>${ico('suite')}</button></li>`;
let trouves: Trouve[] = [], tour = 0;
async function chercher(q: string) {
  const n = ++tour, e = document.querySelector('#auto-trouve'); if (!e) return;
  let b; try { b = await lireBanque(); } catch { e.innerHTML = html`<p class="alerte">La liste d’autos est illisible. Écris la tienne à la main.</p>`.s; return; }
  if (n !== tour) return;
  const r = chercherAuto(b, q); trouves = r.l;
  const choixAn = !r.an && r.annees.length > 1;
  e.innerHTML = q.trim().length < 2 ? '' : !r.l.length ? html`<p class="note">Rien sous ce nom${r.an ? ` en ${r.an}` : ''}. Les gros camions n’ont pas de cote officielle : écris-le à la main.</p>`.s
    : html`${choixAn ? html`<div class="choix annees" role="group" aria-label="Année">${r.annees.map((a) => html`<button type="button" data-a="vehicule-annee" data-v="${a}">${a}</button>`)}</div>` : html`<ul class="liste">${r.l.map((t, i) => ligneTrouve(t, i, r.an ?? t.an))}</ul>`}`.s;
}
function feuilleAjout() {
  trouves = [];
  l.feuille(html`<h2>Quel véhicule?</h2><label>Marque, modèle et année<input id="auto-cherche" type="search" autocomplete="off" placeholder="Mazda 3 2018"></label><div id="auto-trouve"></div><button class="large" data-a="vehicule">L’écrire à la main</button>`);
}
function feuilleVehicule(v: Omit<Vehicule, 'id'> | null, id = '') {
  const u = v?.energie === 'electrique' ? 'kWh' : 'L', val = (n?: number) => (n === undefined ? '' : String(n).replace('.', ','));
  l.feuille(html`<h2>${id ? 'Modifier' : 'Ton véhicule'}</h2><form id="vehicule" data-id="${id}" data-branche="${v?.branche ?? ''}"><label>Nom<input name="nom" required maxlength="50" value="${v?.nom ?? ''}" placeholder="Camion de Simon"></label>
    <fieldset><legend>Énergie</legend>${ENERGIES.map(([e, t]) => html`<label class="puce"><input type="radio" name="energie" value="${e}" ${e === (v?.energie ?? 'ordinaire') ? 'checked' : ''}><span>${t}</span></label>`)}</fieldset>
    <div class="deux"><label>Été, <span data-unite>${u}</span> aux 100 km<input name="ete" inputmode="decimal" required value="${val(v?.ete)}"></label><label>Hiver, <span data-unite>${u}</span> aux 100 km<input name="hiver" inputmode="decimal" value="${val(v?.hiver)}" placeholder="Estimé"></label></div>
    <label><span data-reservoir>${u === 'kWh' ? 'Batterie (kWh)' : 'Réservoir (L)'}</span><input name="reservoir" inputmode="decimal" value="${val(v?.reservoir)}" placeholder="Dans le manuel de l’auto"></label>
    <p class="note">Ton vrai chiffre : au prochain plein, divise les litres mis par les kilomètres faits depuis le plein d’avant, fois 100.</p><button class="principal large">Garder</button></form>${id ? html`<button class="large" data-a="vehicule-effacer" data-v="${id}">Effacer</button>` : ''}`);
}
const lire = (t: string) => { const n = Number(t.trim().replace(',', '.')); return t.trim() && Number.isFinite(n) && n > 0 && n < 1000 ? n : null; };
export function saisieVehicule(f: HTMLFormElement) {
  const d = Object.fromEntries(new FormData(f)) as Record<string, string>, ete = lire(d.ete), avant = vehicules.liste.find((x) => x.id === f.dataset.id), energie = d.energie as Energie;
  const hiver = d.hiver.trim() ? lire(d.hiver) : ete && Math.round(ete * (energie === 'electrique' ? HIVER.electrique : HIVER.essence) * 10) / 10, reservoir = d.reservoir.trim() ? lire(d.reservoir) : undefined;
  if (!ete || !hiver || reservoir === null) { l.avis('Écris la consommation en chiffres, par exemple 10,9.'); return; }
  const id = vehicules.garder({ nom: d.nom.trim(), energie, ete, hiver, reservoir, niveau: avant?.niveau, note: avant?.note, branche: f.dataset.branche && energie !== 'electrique' ? +f.dataset.branche : undefined }, avant?.id);
  if (!avant) vehicules.choisir(id); l.fermer(); if (location.hash !== '#/vehicules') location.hash = '#/vehicules'; else l.redessiner();
}
export const ACTIONS_VEHICULES: Record<string, (v: string, e: HTMLElement) => void | Promise<void>> = {
  'vehicule-nouveau': () => { feuilleAjout(); void lireBanque().catch(() => {}); },
  vehicule: (id) => { const v = vehicules.liste.find((x) => x.id === id); feuilleVehicule(v ?? null, v?.id); },
  'vehicule-prendre': (i) => { const t = trouves[+i]; if (t) feuilleVehicule(depuisBanque(t)); },
  'vehicule-annee': (a) => { const i = document.querySelector<HTMLInputElement>('#auto-cherche'); if (i) { i.value = `${i.value.trim()} ${a}`; void chercher(i.value); } },
  'vehicule-niveau': (x) => { const [id, n] = x.split('>'), v = vehicules.liste.find((y) => y.id === id); if (!v) return; vehicules.garder({ ...v, niveau: +n, note: Date.now() }, id); l.redessiner(); },
  'vehicule-choisir': (id) => { vehicules.choisir(id); l.redessiner(); },
  'vehicule-effacer': (id, e) => { if (!l.confirmer(e)) return; vehicules.effacer(id); l.fermer(); l.redessiner(); },
};
document.addEventListener('input', (ev) => { const x = ev.target as HTMLInputElement; if (x.id === 'auto-cherche') void chercher(x.value); else if (x.id === 'voyage-km') { trajetKm = x.value; document.querySelector('#voyage')!.innerHTML = resultatVoyage().s; } });
document.addEventListener('change', (ev) => {
  const x = ev.target as HTMLInputElement; if (x.name !== 'energie' || x.form?.id !== 'vehicule') return;
  const el = x.value === 'electrique'; x.form.querySelectorAll('[data-unite]').forEach((s) => { s.textContent = el ? 'kWh' : 'L'; }); x.form.querySelector('[data-reservoir]')!.textContent = el ? 'Batterie (kWh)' : 'Réservoir (L)';
});
/** Une ligne dans l'inventaire. */
export const resumeVehicules = (): Brut => html`<h2>Mes véhicules</h2>${vehicules.liste.length ? html`<ul class="liste">${vehicules.liste.map((v) => { const p = plein(v, l.froid()); return html`<li><a class="ligne" href="#/vehicules"><span><b>${v.nom}</b><small>${p ? `${km(p)} avec un plein${l.froid() ? ', au froid' : ''}` : 'Taille du réservoir à écrire'}</small></span>${ico('suite')}</a></li>`; })}</ul>` : html`<p class="note">Jusqu’où vas-tu avec un plein et tes bidons, l’été et l’hiver?</p>`}<a class="bouton large" href="#/vehicules">${vehicules.liste.length ? 'Niveau d’essence et voyage' : 'Ajouter mon auto'}</a>`;
