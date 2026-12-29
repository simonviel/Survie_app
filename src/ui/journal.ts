import { enVolume, endroit, estNourriture, inventaire, joursAvant, type Article } from '../lib/inventaire';
import { journal, numeroJour, type Journee, type Proposition } from '../lib/journal';
import { plan } from '../lib/plan';
import { pref } from '../lib/prefs';
import { prochainRdv } from '../lib/rdv-radio';
import { Brut, enJours, entete, html, ico, jaugeJours, jusquau, nb } from './html';

/** Journal de panne : quoi prendre aujourd'hui, et ce qu'il reste une fois noté. */
interface Lien { redessiner: () => void; avis: (t: string) => void }
let l: Lien;
export const brancherJournal = (x: Lien) => { l = x; };
const debut = () => pref<number | null>('debutPanne', null);
const heure = (t: number) => { const d = new Date(t); return `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`; };

const unite = (a: Article, n: number) => (enVolume(a.type) || (a.type === 'traitement' && a.traite) ? 'L' : a.type === 'propane' ? (n >= 2 ? 'bonbonnes' : 'bonbonne') : estNourriture(a.type) && a.kcal === undefined ? 'repas' : n >= 2 ? 'emballages' : 'emballage');
const enTexte = (a: Article, n: number) => `${nb(n)} ${unite(a, n)}`;
function pourquoi({ a, raison }: Proposition): string {
  const c = inventaire.contenant(endroit(a)), t: string[] = [];
  if (raison === 'congele') t.push('Congelé, à manger d’abord');
  if (raison === 'date') { const j = joursAvant(a.expire!); t.push(j ? `Expire dans ${enJours(j)}` : 'Expire aujourd’hui'); }
  if (raison === 'fixe') t.push('Reste ici si tu pars');
  if (raison === 'sac') t.push(`Dans ton sac de départ : ${c?.nom ?? ''}. Il ne reste que ça`);
  if (a.eau === 'traiter') t.push('À traiter avant de boire');
  if (a.cuire) t.push('À cuire');
  if (raison !== 'sac' && c && c.nom !== 'Maison') t.push(c.nom);
  return t.join('. ');
}
const rangee = (a: Article, n: number | '', note: string) => html`<li><label class="prendre"><span><b>${a.nom}</b><small>${note}</small></span><input name="${a.id}" inputmode="decimal" autocomplete="off" value="${n === '' ? '' : nb(n)}" aria-label="${a.nom}, ${unite(a, 2)}"><small>${unite(a, n === '' ? 2 : n)}</small></label></li>`;
const reste = (a: Article) => `Il en reste ${enVolume(a.type) ? `${nb(a.qte * (a.format ?? 1))} L` : a.type === 'traitement' ? `pour ${nb(a.qte * (a.traite ?? 0))} L` : nb(a.qte)}`;

/** Une ligne pour l'accueil, sous le compteur du frigo. */
export function resumeJournal(): Brut {
  const d = debut(); if (!d) return html``;
  if (!inventaire.articles.length) return html`<a class="ligne" href="#/inventaire"><span><b>Journal de panne</b><small>Note d’abord ce que tu as, pour savoir combien de temps tu tiens</small></span>${ico('suite')}</a>`;
  const r = journal.reste(d), n = journal.aNoter(d);
  return html`<a class="ligne" href="#/journal"><span><b>Journal de panne, jour ${numeroJour(d)}</b><small>Eau ${enJours(r.eau)}, nourriture ${enJours(r.nourriture)}. ${n ? 'Quoi manger aujourd’hui' : 'Aujourd’hui est noté'}</small></span>${ico('suite')}</a>`;
}
export function ligneRadio(): Brut {
  const p = plan.lire(), t = prochainRdv(p.radioHeures);
  return t ? html`<p class="note">Rendez-vous radio à ${heure(t)}${p.radioCanal ? `, ${p.radioCanal}` : ''}. <a href="#/plan">Plan familial</a></p>` : html``;
}
const historique = (n: Journee[], annulable: boolean) => (n.length ? html`<h2>Déjà noté</h2><ul class="liste notes">${[...n].reverse().map((j) => html`<li><b>${new Date(j.t).toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' })}${j.jours > 1 ? `, pour ${enJours(j.jours)}` : ''}</b><small>${j.pris.map((x) => `${x.nom} : ${x.texte}`).join('; ') || 'Rien pris'}</small></li>`)}</ul>${annulable ? html`<button class="discret" data-a="journal-annuler">Annuler la dernière note</button>` : ''}` : html``);

export function vueJournal(): Brut {
  const d = debut();
  if (!d) return html`${entete('Journal de panne', true)}<p>Il démarre avec le compteur du frigo, sur l’accueil en mode Panne. Chaque jour, il te propose quoi manger et boire en premier, puis tu notes ce que tu as vraiment pris.</p><a class="bouton" href="#/guide/conserves">Sauver la viande du congélateur</a>${historique(journal.dernier()?.notes ?? [], false)}`;
  const r = journal.reste(d), n = journal.aNoter(d), but = inventaire.reglages.jours, j = journal.lire(d), tient = Math.min(r.eau, r.nourriture);
  const tete = html`${entete(`Panne, jour ${numeroJour(d)}`, true)}<section class="chrono"><h2>Ce qu’il te reste</h2><ul class="jauges">${jaugeJours('Eau', r.eau, but)}${jaugeJours('Nourriture', r.nourriture, but)}</ul>
    <p class="note">${tient ? `Tu tiens jusqu’au ${jusquau(tient)}.` : 'Tu es au bout d’une réserve. Cherche de l’eau ou de l’aide maintenant.'}${r.estime ? ` Estimation : ${enJours(r.estime)} pas encore ${r.estime > 1 ? 'notés' : 'noté'}.` : ''}</p></section>${ligneRadio()}`;
  if (!n) return html`${tete}<p>Aujourd’hui est noté. Reviens demain.</p><a class="bouton" href="#/inventaire">Corriger l’inventaire</a>${historique(j.notes, true)}`;
  const p = journal.proposer(d), pris = new Set([...p.eau, ...p.nourriture].map((x) => x.a.id)), aTraiter = p.eau.filter((x) => x.a.eau === 'traiter').reduce((t, x) => t + x.n, 0), traite = p.autres.find((a) => a.type === 'traitement');
  const autres = inventaire.articles.filter((a) => a.qte > 0 && !pris.has(a.id) && !a.gel && a.eau !== 'laver' && (estNourriture(a.type) || a.type === 'eau') && !inventaire.contenant(endroit(a))?.loin);
  const liste = (t: string, x: Proposition[], vide: string) => html`<h2>${t}</h2>${x.length ? html`<ul class="liste">${x.map((y) => rangee(y.a, y.n, pourquoi(y)))}</ul>` : html`<p class="alerte">${vide}</p>`}`;
  return html`${tete}
    ${p.aTrier.length ? html`<p class="alerte">Congelé depuis trop longtemps sans courant : ${p.aTrier.map((a) => a.nom).join(', ')}. Garde seulement ce qui est encore givré ou à 4 °C et moins. <a href="#/guide/frigo">Quoi jeter</a></p>` : p.nourriture.some((x) => x.raison === 'congele') ? html`<p><a href="#/guide/conserves">Trop de viande à dégeler? La sauver</a></p>` : ''}
    <p class="note">Proposition pour ${n > 1 ? `les ${n} derniers jours` : 'aujourd’hui'}. Vide le frigo d’abord, puis corrige les chiffres : seul ce que tu notes sort de l’inventaire.</p>
    <form id="journal">${liste('À manger en premier', p.nourriture, 'Aucune nourriture prête à manger n’est notée.')}${liste('À boire et pour cuisiner', p.eau, 'Aucune eau potable n’est notée.')}
      ${p.autres.length || autres.length ? html`<details ${aTraiter ? 'open' : ''}><summary>Gaz, pastilles, essence, autre chose</summary><ul class="liste">${p.autres.map((a) => rangee(a, a === traite && aTraiter ? aTraiter : '', reste(a)))}${autres.map((a) => rangee(a, '', reste(a)))}</ul></details>` : ''}
      <button class="principal large">Noter et enlever de l’inventaire</button></form>${historique(j.notes, true)}`;
}
export function noterJournal(f: HTMLFormElement) {
  const d = debut(); if (!d) return;
  const saisie: Record<string, number> = {};
  for (const [id, v] of new FormData(f)) {
    const t = String(v).replace(/[\s\u00a0\u202f]/g, '').replace(',', '.'); if (!t) continue;
    const n = Number(t); if (!Number.isFinite(n) || n < 0) { l.avis('Écris des chiffres, par exemple 2 ou 1,5.'); f.querySelector<HTMLInputElement>(`[name="${CSS.escape(id)}"]`)?.focus(); return; }
    saisie[id] = n;
  }
  journal.noter(d, saisie, enTexte); l.redessiner(); window.scrollTo(0, 0); l.avis('Noté. L’inventaire est à jour.');
}
export const ACTIONS_JOURNAL: Record<string, () => unknown> = { 'journal-annuler': () => { const d = debut(); if (d) { journal.annuler(d); l.redessiner(); l.avis('Remis dans l’inventaire.'); } } };
