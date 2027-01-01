import { chose } from './content/choses';
import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow-condensed/latin-600.css';
import './style.css';
import { App } from '@capacitor/app';
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { DEFS, DESSINS } from './content/dessins';
import { IMAGES, type ImageLibre } from './content/images-guides';
import { bulles as bullesUrgence, GUIDES, guidesUrgents, guide, horsSaison } from './content/guides';
import { PHASES, type Crise } from './content/scenarios';
import { CONTACT, GROUPES, leTheme, NOMS, PAGES, PICTO_CAT, rangsDe, SITUATIONS, THEMES, type Choix, type Mode, type Theme } from './content/menu';
import type { Picto } from './content/pictos';
import { DISPARUS, EMETTEURS, REGIONS, type Poste } from './content/radio';
import { type Guide } from './content/types';
import { COURT, PLANCHES, type Planche } from './content/planches';
import { ConnexionBle } from './lib/ble';
import { cap, direction, distance, extrairePosition, fmtDistance, fmtPos, textePosition, type Pos } from './lib/geo';
import { detaillee, trous } from './lib/trous';
import { coffre } from './lib/coffre';
import { defautPhrase } from './lib/coffre-chiffre';
import { ageDe, BESOINS, famille, groupe, resumer, type Personne } from './lib/famille';
import { combien, depasse, dire24, direMax, oublier, prendre, prochaine, prochainesPermises, total24, type Dose } from './lib/doses';
import { aPosologie, avecPosologie, direPosologie, direPrise, enUnites, lirePosologie, UNITES, uniteDe, type Posologie, type Unite } from './lib/posologie';
import { ALIMENTS } from './content/aliments';
import { CONSO, GAZ_LITRE, GAZ_PAR_LITRE, GAZ_PETITE, HEURES_JOUR, type Systeme, traiteParUnite, type Genre as GenreTraitement } from './lib/systeme';
import { apport, bientotPerime, CARBURANTS, carburantsDe, type Carburant, enLitres, enVolume, JOURS_CONGELE, poids as poidsArticle, TROP_LOURD_KG, type UniteVolume, type UsageEau, EAU_A_BOIRE, eauParJour, endroit, estNourriture, inventaire, kcalEmballage, kcalParJour, JOURS_SAC, joursAvant, lireQuantite, MAISON, perime, prochaineVerif, type Article, type Bilan, type Contenant, type Ligne } from './lib/inventaire';
import { rappel } from './lib/rappel';
import { argent, reperesPile, enMah, enWh, mesureDe, unitePiles } from './lib/mesures';
import { casesDe, choisi, grilleRayons, trouverAjout, vueAjout } from './ui/rayons';
import { dansJours, renouveler } from './lib/expiration';
import { materielDe, typeDe, type Place, type Trouve } from './lib/materiel';
import { materiel } from './content/materiel';
import { capActuel, demarrerGps, arreterGps, estRecent, gps, releverGps, surGps } from './lib/gps';
import { CATALOGUE, livres, taille, type Trouvaille } from './lib/livres';
import { GENRES_LIEUX, lieuxProches, type Trouves } from './lib/lieux';
import { maj } from './lib/maj';
import { saison } from './lib/saison';
import { meteo, type Lieu, type Meteo } from './lib/meteo';
import { Geolocation } from '@capacitor/geolocation';
import { coller, croixRouge, partager, partagerFichier, surTexteRecu } from './lib/apps';
import { estPartage, partage, type Fusion, type Paquet } from './lib/partage';
import { dernierEtat, enRetard, ETATS_MOI, nomEtat, type Etat, type Nouvelles } from './lib/etat';
import { creerPosition, HEURES, MAX_GENS, positionsRecues, releverPosition, type Quoi } from './lib/position';
import { sinistre, sinistresDe } from './content/sinistres';
import { SCENES } from './content/scenes';
import { LIEN, QR } from './content/partage';
import { Assembleur, carres, decouper, tracer, viser } from './lib/qr';
import { images } from './lib/images';
import { chargerPoints, effacerPoint, garderPoint, GENRES, points, type Genre } from './lib/points';
import { plan, RDV, type Plan } from './lib/plan';
import { pref, setPref } from './lib/prefs';
import { proches } from './lib/proches';
import { octets, Radio, type Contact, type EtatMsg, type Message } from './lib/radio';
import { chercher, motsDe, normaliser } from './lib/recherche';
import { longueur, retourVers, trace } from './lib/trace';
import { manqueA, raisonDe, type Ajout, couvre, detail, planifier, supprimerZone, telecharger, zones, type Avancement, type Bbox, type Zone } from './lib/tuiles';
import { bluetooth, horsLigne, installee, iphone, surWeb } from './lib/web';
import { appareilDe, blocNotices, listeNotices, offreDe, puces as pucesAppareil, titreNotice, vueNotice, vueTrouver } from './ui/notices';
import { A_NOTICE, aNotice, APPAREILS, nomComplet, type Appareil, type Notice } from './content/appareils';
import { notices, preuveDe } from './lib/notices';
import { entete, Brut, enJours, html, ico, jaugeJours, jusquau, nb } from './ui/html';
import { choixGuide, grille, picto, roue } from './ui/menu';
import { ACTIONS_INTENTIONS, apercu, brancherIntentions, feuilleIntention, lesIntentions, listeIntentions, majFeuille, marquesIntentions, saisieIntention, saisieRejoindre, surIntention, vueIntention } from './ui/intentions';
import { lireIntention } from './lib/intention';
import { ACTIONS_APPEL, brancherAppel, attente, saisieAppel, saisieSignal, surAppel, surTexte, vueAppel, vueSignal } from './ui/appel';
import { abaisser, brancherGlisser, poignee } from './ui/glisser';
import { ACTIONS_ALERTE, accorderAlertes, attenteAlertes, brancherAlerte, caseEcoute, demarrerAlertes, feuilleRelais, gensAlerte, legendeRelais, pointsRelais, saisieAlerte, saisieSilence, suiviAlertes, surAlerte, vueDetresse, vuePartir, vueRelais, vueSilence } from './ui/alerte';
import { veille as garde } from './lib/veille';
import { ACTIONS_MISSION, brancherMission, butMission, feuilleDanger, majMission, majQuestions, questions, recus, saisieDanger, sortie, suiteDanger, surDanger, surQuestion, vueMission } from './ui/mission';
import { ACTIONS_JOURNAL, brancherJournal, noterJournal, resumeJournal, vueJournal } from './ui/journal';
import { ecrireHeures, lireHeures, prochainRdv } from './lib/rdv-radio';
import { signaux } from './lib/signaux';
import { CATEGORIES, caseDuType, categorieDe } from './content/rayons';
import { ACTIONS_DEPART, brancherDepart, caseDuSac, majFeuilleOu, marque, tuile, tuilesChoses, vueDepart } from './ui/depart';
import { depart, MOYENS, toucher, type Case } from './lib/depart';
import { ACTIONS_OUTILS, boutonsSignaux, brancherOutils, majOutils, quitterOutils, saisieOutils, vueOutils } from './ui/outils';
import { ACTIONS_ROUTES, brancherRoutes, guidageActif, lienRoute, ouvrirRoute, quitterRoute, vueRoute } from './ui/routes';
import { ACTIONS_VEHICULES, brancherVehicules, resumeVehicules, saisieVehicule, vueVehicules } from './ui/vehicules';
import type * as CarteUI from './ui/carte';

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const radio = new Radio({ choisir: ConnexionBle.choisir, creer: (id) => new ConnexionBle(id) });
const position = creerPosition(radio, releverPosition);
/** Contacts avec leur dernière position connue : l'annonce de leur radio ou un message, le plus récent des deux. */
const avecPos = (c: Contact): Contact => { const r = positionsRecues(radio.messages, c); return r ? { ...c, pos: r.pos } : c; };

let mode = pref<Mode>('mode', 'preparation');
let coches = new Set(pref<string[]>('coches', []));
let debutPanne = pref<number | null>('debutPanne', null);
let destination = pref<string | null>('destination', null);
let listeZones: Zone[] = [];
let dl: { id: string; nom: string; quoi?: Ajout; muet: boolean; a: Avancement; stop: AbortController } | null = null;
let ui: typeof CarteUI | null = null;
let recherche = '';
let metronome: ReturnType<typeof setInterval> | null = null;
let aEnvoyer = '';
let dansLivres: { q: string; l: Trouvaille[] } | null = null;
let meteoEnCours = false;
let erreurMeteo = '';

const route = () => location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
const estMode = (r: string): r is Mode => SITUATIONS.some((x) => x.id === r);
/** L'accueil d'une situation, roue ouverte ou non. */
const surAccueil = () => estMode(route()[0]);
const accueil = () => `#/${mode}`;
const aller = (h: string) => { location.hash = h; };
const heure = (t: number) => new Date(t).toLocaleString('fr-CA', { ...(Date.now() - t > 72e6 ? { day: 'numeric', month: 'short' } : {}), hour: '2-digit', minute: '2-digit' });
const duree = (ms: number) => { const m = Math.max(0, Math.round(ms / 60000)); return m < 60 ? `${m} min` : m < 2880 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${Math.floor(m / 1440)} jours`; };

let tAvis: ReturnType<typeof setTimeout>;
function avis(t: string) { $('#avis').textContent = t; clearTimeout(tAvis); tAvis = setTimeout(() => { $('#avis').textContent = ''; }, 5000); }

// ------------------------------------------------------------------ Structure
function dessinerCadre() {
  const [r, a] = route();
  document.documentElement.dataset.mode = mode;
  if (Capacitor.isNativePlatform()) void SystemBars.setStyle({ style: mode === 'bugout' ? SystemBarsStyle.Light : SystemBarsStyle.Dark });
  const s = SITUATIONS.find((x) => x.id === mode)!;
  $('#tete').hidden = !r;
  $('#tete').innerHTML = html`<a class="ici-situation" href="${accueil()}">${picto(mode)}<b>${s.nom}</b></a><a class="bouton" href="#/">Changer</a>`.s;
  const n = radio.nonLus(), roueContact = estMode(r) && a === 'contact';
  const actif = !r || (estMode(r) && !roueContact) ? 'accueil' : roueContact || r === 'messages' ? 'contact' : r === 'guides' || r === 'livres' ? 'chercher' : r === 'carte' ? 'carte' : '';
  const onglet = (id: string, h: string, p: Picto, t: string) => html`<a href="${h}" ${actif === id ? html`aria-current="page"` : ''}>${picto(p)}<span>${t}</span>${id === 'contact' && n ? html`<b class="pastille">${n}</b>` : ''}</a>`;
  $('#nav').innerHTML = html`${onglet('accueil', r ? accueil() : '#/', 'accueil', 'Accueil')}${onglet('carte', '#/carte', 'carte', 'Carte')}<button class="urgence" data-a="urgence">${picto('urgence')}<span>Urgence</span></button>${onglet('contact', `${accueil()}/contact`, 'communication', 'Contact')}${onglet('chercher', '#/guides', 'chercher', 'Chercher')}`.s;
}

const lienGuide = (g: Guide) => html`<li><a class="ligne avec-picto" href="#/guide/${g.id}"><i class="ton-${PICTO_CAT[g.cat][1]}">${picto(g.id as Picto)}</i><span>${g.titre}</span>${ico('suite')}</a></li>`;

// ------------------------------------------------------------------ Accueil
/** Phases que la personne a ouvertes ou fermées elle-même. Sinon, la première pas finie est ouverte. */
const phasesTouchees = new Map<string, boolean>();
/** Écran d'ouverture : dire où on en est, en un toucher. */
const vueOuverture = () => html`<div id="maj">${blocMaj()}</div>${blocInstaller()}${questions()}<h1 class="question">Où en es-tu?</h1><div class="situations">${SITUATIONS.map((s) => html`<button class="situation s-${s.id}" data-a="mode" data-v="${s.id}">${picto(s.id)}<span><b>${s.nom}</b><small>${s.id === 'mission' && sortie ? 'En cours : reprendre' : s.sous}</small></span></button>`)}</div>`;

/** Ce que l'app sait déjà, écrit en deux mots sous le pictogramme. */
function infoTheme(t: Theme): { info?: string; alerte?: boolean } {
  if (t.h === '#/inventaire') { if (!inventaire.articles.length) return {}; const b = inventaire.bilan(), j = Math.min(b.eau, b.nourriture), v = inventaire.aRemplacer().length; return v ? { info: `${v} à remplacer`, alerte: true } : { info: enJours(j), alerte: j < inventaire.reglages.jours }; }
  if (t.id === 'sacs' || t.id === 'partir') { const v = inventaire.aVerifier().length; return v && (t.id === 'sacs' || inventaire.sacs().length) ? { info: `${v} ${v > 1 ? 'sacs' : 'sac'} à vérifier`, alerte: true } : {}; }
  if (t.h === '#/radio') { const m = meteo.de('ici'), n = m ? alertesActives(m).length : 0; return n ? { info: n > 1 ? `${n} alertes` : 'Alerte', alerte: true } : {}; }
  if (t.id === 'marcher' && trace.actif) return { info: fmtDistance(longueur(trace.points)) };
  if (t.id === 'signaler' && (signaux.lampe !== 'non' || signaux.siffle)) return { info: 'En marche', alerte: true };
  return {};
}
const themes = () => grille(THEMES[mode].map((t) => ({ p: t.p, n: t.nom, h: t.h ?? `#/${mode}/${t.id}`, ton: t.ton, ...infoTheme(t) })), 'outil');
function vueAccueil(): Brut {
  if (mode === 'bugout') return html`${teteIci()}${themes()}`;
  if (mode === 'panne') return html`${tetePanne()}${prochaineTache()}${themes()}`;
  return html`<div id="maj">${blocMaj()}</div>${blocInstaller()}${prochainePreparation()}${themes()}
    <div class="deux pied"><button data-a="partager-app">Partager l’app</button><button data-a="chercher-maj">Mettre à jour<small>Version ${__VERSION__}</small></button></div>${rappel.disponible ? html`<button class="large" data-a="essai-avis">Tester un avis</button>` : ''}
    <p class="source">Pictogrammes : game-icons.net (CC BY 3.0, modifiés), Health Icons, Material Design Icons.</p>`;
}
/** Une seule ligne : la première chose pas faite. La liste entière est derrière. */
function prochaineTache(): Brut {
  const l = PHASES.panne.flatMap((p) => p.taches), t = l.find((x) => !coches.has(x.id)), n = l.filter((x) => coches.has(x.id)).length;
  return html`<a class="suite" href="#/listes/panne">${picto('liste')}<span><small>${t ? `À faire, ${n} sur ${l.length}` : 'Ma liste de panne'}</small><b>${t ? t.t : 'Tout est fait'}</b></span>${ico('suite')}</a>`;
}
function prochainePreparation(): Brut {
  const l = aPreparer(), t = l.find((x) => !x[0]), n = l.filter((x) => x[0]).length;
  return html`<a class="suite" href="${t ? t[2] : '#/listes/preparation'}">${picto('preparation')}<span><small>${t ? `Prochaine étape, ${n} sur ${l.length}` : `${n} sur ${l.length}`}</small><b>${t ? t[1] : 'Prêt pour le hors-ligne'}</b></span>${ico('suite')}</a>`;
}
/** Les roues sont des pages : Retour revient à la roue, puis à l'accueil. */
const roueOuverte = () => (surAccueil() ? leTheme(mode, route()[1]) : undefined);
const allume = (c: Choix) => (c.a === 'lampe' ? signaux.lampe === c.v : c.a === 'sifflet' && signaux.siffle);
function poserRoue() {
  const t = roueOuverte(), e = $('#roue');
  e.hidden = !t?.choix;
  e.innerHTML = t?.choix ? roue(t, mode, allume, (c) => (t === CONTACT && c.p === 'meshcore' ? radio.nonLus() : 0)).s : '';
}
const fermerRoue = () => { if (history.length > 1) history.back(); else aller(accueil()); };
function vueListes(quoi?: string): Brut {
  const m = quoi && estMode(quoi) ? quoi : mode;
  return m === 'preparation' ? html`${entete('À préparer', true)}${preparation()}` : html`${entete(m === 'panne' ? 'Liste de panne' : 'Sac et départ', true)}${blocListes(m === 'panne' ? 'panne' : 'bugout')}`;
}
function blocListes(m: Crise): Brut {
  const faites = (p: (typeof PHASES)[Crise][number]) => p.taches.filter((t) => coches.has(t.id)).length;
  const encours = PHASES[m].find((p) => faites(p) < p.taches.length);
  return html`${PHASES[m].map((p) => html`<details class="phase" data-phase="${m + p.nom}" ${phasesTouchees.get(m + p.nom) ?? p === encours ? 'open' : ''}><summary>${p.nom}<small>${faites(p)} sur ${p.taches.length}</small></summary><ul class="taches">
        ${p.taches.map((t) => html`<li><label><input type="checkbox" data-a="coche" data-v="${t.id}" ${coches.has(t.id) ? 'checked' : ''}><span>${t.t}</span></label>
          ${t.guide ? html`<a class="rond" href="#/guide/${t.guide}" aria-label="Guide : ${guide(t.guide)!.titre}">${ico('guides')}</a>` : t.lien ? html`<a class="rond" href="${t.lien}" aria-label="Ouvrir">${ico(t.lien.includes('carte') ? 'carte' : 'messages')}</a>` : ''}</li>`)}
      </ul></details>`)}
    ${PHASES[m].some((p) => faites(p)) ? html`<button class="discret" data-a="decocher" data-v="${m}">Décocher toute la liste ${m === 'panne' ? 'Panne' : 'Bugout'}</button>` : ''}`;
}

/** Sur iPhone, Safari et l'icône ont chacun leurs données : ce qui est noté avant l'installation ne suit pas. */
function blocInstaller(): Brut {
  if (installee && !horsLigne.pret) return html`<p class="${horsLigne.erreur ? 'alerte' : 'note'}">${horsLigne.erreur ? 'L’app n’est pas gardée sur ce téléphone. Rouvre-la avec du réseau.' : 'L’app se garde sur ce téléphone. Attends que ce message parte avant de couper le réseau.'}</p>`;
  if (installee || !iphone) return html``;
  return html`<section class="maj"><p><b>Mets l’app sur ton écran d’accueil avant de t’en servir</b></p><p>Touche Partager (parfois caché dans le menu « … »), puis « Sur l’écran d’accueil ». Ouvre ensuite Survie par son icône, avec du réseau la première fois.</p><p>Ce que tu notes ici, dans Safari, ne suivra pas dans l’app.</p></section>`;
}

function blocMaj(): Brut {
  const v = maj.version;
  if (!v?.offerte) return html``;
  const nom = v.nom ? `Version ${v.nom}` : 'Nouvelle version', pese = v.mo ? ` (${v.mo} Mo)` : '';
  if (maj.pct !== null) return html`<section class="maj"><p><b>${maj.pct < 100 ? `${nom} : téléchargement, ${maj.pct} %` : `${nom} : je termine…`}</b></p><progress value="${maj.pct}" max="100"></progress></section>`;
  const pret = maj.prete || surWeb;
  return html`<section class="maj"><p><b>${pret ? `${nom} prête` : `${nom} offerte${pese}`}</b>. ${v.notes}</p>${maj.erreur ? html`<p class="alerte">${maj.erreur}</p>` : maj.attend ? html`<p>${maj.attend}</p>` : maj.prete && v.silencieux ? html`<p>Elle s’installera toute seule quand tu quitteras l’app.</p>` : ''}
    <button data-a="maj">${pret ? 'Installer maintenant' : maj.erreur ? 'Réessayer' : 'Télécharger et installer'}</button></section>`;
}

function tetePanne(): Brut {
  if (!debutPanne) return html`<section class="chrono"><h2>Plus de courant? Lance le compteur du frigo</h2>
    <div class="choix depuis"><button class="principal" data-a="debut-panne" data-v="0">Maintenant</button><span>ou il y a</span>${[1, 2, 4, 12].map((h) => html`<button data-a="debut-panne" data-v="${h}">${h} h</button>`)}</div></section>`;
  const e = Date.now() - debutPanne;
  const barre = (nom: string, h: number, fini: string) => {
    const reste = h * 36e5 - e;
    return html`<li class="${reste <= 0 ? 'fini' : ''}"><span>${nom}</span><b>${reste > 0 ? `encore ${duree(reste)}` : fini}</b><i style="--p:${Math.max(0, Math.min(1, reste / (h * 36e5)))}"></i></li>`;
  };
  return html`<section class="chrono"><div class="chrono-haut"><h2>Sans courant depuis ${duree(e)}</h2><button data-a="fin-panne">C’est revenu</button></div>
    <ul class="jauges trois-jauges">${barre('Frigo fermé', 4, 'à trier')}${barre('Congélo à moitié', 24, 'à trier')}${barre('Congélo plein', 48, 'à trier')}</ul>${resumeJournal()}</section>`;
}

/** « 3,2 km au nord », ou « tu y es » quand la distance se perd dans l'erreur du GPS. */
const ou = (a: Pos & { precision?: number }, b: Pos) => { const d = distance(a, b); return d < Math.max(20, a.precision ?? 0) ? 'tu y es' : `${fmtDistance(d)} au ${direction(cap(a, b))}`; };
/** Le calcul d'itinéraire se fait dans l'app de navigation installée (CoMaps, Organic Maps…), même sans réseau. */
const lienItineraire = (p: Pos, nom = '') => { if (iphone) return `https://maps.apple.com/?daddr=${p.lat.toFixed(6)},${p.lon.toFixed(6)}`; const c = `${p.lat.toFixed(6)},${p.lon.toFixed(6)}`; return `geo:${c}?q=${c}${nom ? `(${encodeURIComponent(nom)})` : ''}`; };
const boutonItineraire = (p: Pos, nom?: string) => html`<div class="deux y-aller"><a class="bouton" href="${lienRoute(p, nom)}">${picto('petites-routes')}Y aller</a><a class="bouton" href="${lienItineraire(p, nom)}">${ico('fleche')}${iphone ? 'Plans' : 'CoMaps'}</a></div>`;
const dest = () => points.find((p) => p.id === destination) ?? points.find((p) => p.genre === 'ralliement') ?? null;
/** Ce que la flèche vise : le chemin du retour s'il est demandé, sinon la destination. */
function but(): (Pos & { nom: string; reste?: number; arrive?: boolean }) | null {
  const l = trace.retour ? trace.aSuivre() : [];
  if (!l.length) return (mode === 'mission' && butMission()) || dest();
  const v = gps.fix ? retourVers(l, gps.fix) : null;
  return v ? { ...v.cible, nom: 'Retour sur tes pas', reste: v.reste, arrive: v.arrive } : { lat: l[0][1], lon: l[0][2], nom: 'Retour sur tes pas' };
}
const enBref = (t: string, n: number) => (t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t);
/** Angles gardés en continu : passer de 359° à 1° ne fait pas faire un tour complet au cadran. */
const angles = { rose: 0, vers: 0 };
const suivreAngle = (n: keyof typeof angles, cible: number) => { angles[n] += ((cible - angles[n]) % 360 + 540) % 360 - 180; return angles[n].toFixed(1); };
/** Cadran : le haut est le devant du téléphone. Sans boussole, le nord reste en haut. */
function etatCadran() {
  const f = gps.fix, d = but(), h = capActuel(), c = f && d && ou(f, d) !== 'tu y es' ? cap(f, d) : null;
  return { style: `--rose:${suivreAngle('rose', -(h ?? 0))}deg;--vers:${c === null ? 0 : suivreAngle('vers', c - (h ?? 0))}deg`, classe: `cadran${h === null ? ' inconnue' : ''}${c === null ? ' sans-but' : ''}` };
}
function texteIci(): Brut {
  const f = gps.fix, d = but(), h = capActuel(), cible = f && d ? (d.reste === undefined ? ou(f, d) : d.arrive ? 'tu y es' : '') : '';
  return html`${d ? html`<p>${enBref(d.nom, 28)}</p><p class="grand">${!f ? 'Distance inconnue' : cible === 'tu y es' ? 'Tu y es' : fmtDistance(d.reste ?? distance(f, d))}</p>${f && cible !== 'tu y es' ? html`<p>Vers le ${direction(cap(f, d))}, ${d.reste === undefined ? 'à vol d’oiseau' : 'par ton chemin'}</p>` : ''}` : html`<p class="grand">${h === null ? 'Ma position' : `Cap ${direction(h)}`}</p>`}
    <p class="ou">${f ? html`<b>${fmtPos(f)}</b><small>${gps.actif && !estRecent(f) ? 'Recherche du signal… ' : ''}${estRecent(f) ? `Précis à ${Math.round(f.precision)} m` : `Relevée ${ilYA(f.temps)}`}${h === null ? '. Nord en haut' : ''}</small>` : html`<small>${gps.actif ? 'Recherche du signal GPS…' : 'Touche « Localiser » pour l’afficher'}</small>`}</p>
    ${gps.erreur ? html`<p class="alerte">${gps.erreur}</p>` : ''}`;
}
const boutonGps = () => html`${ico('position')}${gps.actif && !gps.auto ? 'Arrêter' : 'Localiser'}`;
function teteIci(): Brut {
  const d = (mode === 'mission' && butMission()) || dest(), k = etatCadran();
  return html`<section class="ici"><div class="ici-haut">
      <svg id="cadran" class="${k.classe}" style="${k.style}" viewBox="0 0 120 120" role="img" aria-label="Boussole"><circle cx="60" cy="60" r="56"/><g class="rose">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => html`<path d="M60 7V${a % 90 ? 12 : 9}" transform="rotate(${a} 60 60)"/>`)}<text x="60" y="26" class="nord">N</text><text x="101" y="66">E</text><text x="60" y="107">S</text><text x="19" y="66">O</text></g><path class="vers" d="M60 32 78 80 60 70 42 80z"/><path class="aig" d="M60 34 66 60H54z"/></svg>
      <div id="ici-texte">${texteIci()}</div></div>
    <div class="ronds"><button id="b-gps" data-a="gps">${boutonGps()}</button><a href="#/carte">${ico('carte')}Carte</a>${trace.retour ? html`<a href="#/trajet">${ico('point')}Trajet</a>` : d ? html`<a href="${guidageActif() ? '#/carte/route' : lienRoute(d, d.nom)}">${ico('fleche')}Itinéraire</a>` : html`<a href="#/carte/ajouter">${ico('point')}Destination</a>`}<button data-a="envoyer-position">${ico('envoyer')}Envoyer</button></div></section>`;
}
/** Ne touche qu'à ce qui a changé : redessiner un bouton pendant qu'on appuie dessus ferait perdre le toucher. */
function majIci() {
  const c = $('#cadran'), t = $('#ici-texte'), b = $('#b-gps'); if (!c) return;
  const k = etatCadran();
  c.setAttribute('class', k.classe); c.setAttribute('style', k.style);
  for (const [e, s] of [[t, texteIci().s], [b, boutonGps().s]] as const) if (e.dataset.vu !== s) { e.dataset.vu = s; e.innerHTML = s; }
}

function aPreparer(): [boolean, string, string][] {
  const f = gps.fix;
  const l: [boolean, string, string][] = [
    [famille.personnes.length > 0, 'Dire qui vit chez toi', '#/famille'],
    [inventaire.articles.length > 0, 'Noter ton eau et ta nourriture', '#/inventaire'],
    [f ? couvre(listeZones, f) : listeZones.some((z) => z.zoom >= 12), f && listeZones.length && !couvre(listeZones, f) ? 'Télécharger la carte d’ici' : 'Télécharger la carte de ta région', '#/carte/zones'],
    [points.some((p) => p.genre === 'ralliement'), 'Placer un point de ralliement', '#/carte/ajouter'],
    ...(bluetooth ? [[!!radio.appareil, 'Jumeler ton companion MeshCore', '#/messages'] as [boolean, string, string]] : []),
    [!!pref('fiche', ''), 'Remplir ta fiche médicale', '#/fiche'],
  ];
  if (surWeb) l.unshift([horsLigne.pret, horsLigne.pret ? 'App gardée sur ce téléphone' : horsLigne.erreur ? 'App pas gardée : rouvre-la avec du réseau' : 'App en train de se garder sur ce téléphone…', '#/listes/preparation']);
  return l;
}
function preparation(): Brut {
  const l = aPreparer();
  const n = l.filter((x) => x[0]).length;
  if (n === l.length) return html`<p class="note">Prêt pour le hors-ligne : ${bluetooth ? 'carte, ralliement, radio et fiche' : 'carte, ralliement et fiche'} sont en place.</p>`;
  return html`<section class="phase"><h2>À préparer quand tu as du réseau<small>${n} sur ${l.length}</small></h2><ul class="liste">${l.map(([ok, t, h]) => html`<li><a class="ligne ${ok ? 'ok' : ''}" href="${h}"><span>${t}</span>${ico(ok ? 'coche' : 'suite')}</a></li>`)}</ul></section>`;
}

// ------------------------------------------------------------------ Guides
function vueGuides(cat?: string): Brut {
  const t = GROUPES.find((x) => x.id === cat);
  if (t) return html`${entete(t.nom, true)}${rangsDe(t).map(([n, l]) => html`${n ? html`<h2>${n}</h2>` : ''}${grille(l, t.ton)}`)}`;
  return html`<h1 class="cache">Chercher</h1><input id="q" type="search" placeholder="Garrot, eau, inventaire…" aria-label="Chercher dans l’app" value="${recherche}" autocomplete="off"><div id="resultats">${resultats()}</div>`;
}
/** Les pages de l'app se cherchent comme les guides. */
const chercherPages = (q: string) => chercher(PAGES.map((p) => ({ id: p.h!, cat: 'eau', titre: p.n, mots: p.mots ?? '', etapes: [], sources: [] })), q).map((x) => PAGES.find((p) => p.h === x.id)!);
function resultats(): Brut {
  if (!recherche.trim()) return grille([...GROUPES.map((t) => ({ p: t.p, n: t.nom, h: `#/guides/${t.id}`, ton: t.ton })), { p: 'sinistres' as Picto, n: 'Sinistres', h: '#/sinistres', ton: 'feu' as const }, { p: 'papiers' as Picto, n: 'Papiers', h: '#/coffre', ton: 'papier' as const }, ...(livres.disponible ? [{ p: 'livres' as Picto, n: 'Livres', h: '#/livres', ton: 'papier' as const }] : []), { p: 'pente', n: 'Outils du cell', h: '#/outils', ton: 'reserve' }], 'outil');
  const pages = chercherPages(recherche);
  const r = chercher(GUIDES, recherche);
  const l = dansLivres?.q === recherche ? dansLivres.l : [];
  const autres = l.length ? html`<h2>Dans tes livres</h2><ul class="liste">${l.map((x) => html`<li><button class="ligne" data-a="ouvrir-livre" data-v="${x.livre}" data-c="${x.chemin}"><span>${x.titre}<small>${livres.liste.find((y) => y.id === x.livre)?.titre}</small></span>${ico('suite')}</button></li>`)}</ul>` : '';
  if (r.length || l.length || pages.length) return html`${r.length ? html`<ul class="liste">${r.map(lienGuide)}</ul>` : ''}${pages.length ? html`<h2>Dans l’app</h2>${grille(pages, 'outil')}` : ''}${autres}`;
  return html`<p class="vide">Rien pour « ${recherche} ». Essaie un mot plus simple, comme « brûlure » ou « eau ».</p>`;
}
// ------------------------------------------------------------------ Sinistres
const VERDICT = { pars: 'Partir', reste: 'Rester', selon: 'Rester ou partir' };
const vueSinistres = () => html`${entete('Qu’est-ce qui arrive?', true)}<div class="sinistres">${sinistresDe(cetteSaison()).map((s) => html`<a class="carreau ton-${s.tete === 'pars' ? 'soins' : s.tete === 'reste' ? 'eau' : 'feu'}" href="#/guide/${s.id}">${picto(s.id as Picto)}<b>${NOMS[s.id as keyof typeof NOMS]}</b><em>${VERDICT[s.tete]}</em></a>`)}</div>
    <a class="bouton large" href="#/urgence">${picto('blesse')}Quelqu’un est blessé</a>`;
/** Rester ou partir, et ce que l'app sait déjà : où se retrouver, où sont les sacs. */
function blocSinistre(id: string): Brut {
  const s = sinistre(id); if (!s) return html``;
  const r = s.rdv === undefined ? null : plan.lire().rdv[s.rdv], sacs = inventaire.grandsSacs().filter((c) => !inventaire.auLoin(c.id));
  const reste = s.reste ? html`<p class="${s.tete === 'reste' ? 'fort' : ''}"><b>${{ pars: 'Reste seulement si', reste: 'Reste', selon: 'Reste si' }[s.tete]}</b>${s.reste}</p>` : '', pars = s.pars ? html`<p class="${s.tete === 'reste' ? '' : 'fort'}"><b>${s.tete === 'selon' ? 'Pars si' : 'Pars'}</b>${s.pars}</p>` : '';
  return html`<section class="verdict"><h2>${s.mot}</h2>${SCENES[id] ? html`${new Brut(DEFS)}<svg class="dessin" viewBox="0 0 320 216" role="img" aria-label="${s.mot}">${new Brut(SCENES[id])}</svg>` : ''}${s.tete === 'reste' ? html`${reste}${pars}` : html`${pars}${reste}`}</section>
    ${s.rdv !== undefined ? html`<a class="ligne seule" href="#/plan"><span>${r!.texte ? html`Point de rencontre : <b>${r!.texte}</b>` : 'Aucun point de rencontre noté'}<small>${r!.texte ? RDV[s.rdv] : 'Choisis-le maintenant, avec toute la maison'}</small></span>${ico('suite')}</a>` : ''}
    ${s.rdv === 2 ? html`<button class="principal large" data-a="je-pars">Je pars : ma liste de départ</button>${sacs.length ? html`<p class="note">Tes sacs : ${sacs.map((c) => `${c.nom}${ouEst(c) ? ` (${ouEst(c)})` : ''}`).join(', ')}.</p>` : ''}` : ''}`;
}
const liensSinistre = (id: string) => { const l = sinistre(id)?.liens.map((i) => guide(i)!); return l ? html`<h2>Tu en auras peut-être besoin</h2>${grille(l.map((x) => ({ ...choixGuide(x.id), ton: PICTO_CAT[x.cat][1] })), 'outil')}` : ''; };
const imageLibre = (i: ImageLibre) => html`<img class="photo-guide" src="${i.src}" alt="${i.alt}">`;
const enPlace = (p: Place, m: string) => html`<b>${p.lieu}</b>${[normaliser(p.nom).includes(normaliser(m).split(' ')[0]) || normaliser(m).startsWith(normaliser(p.nom)) ? '' : `« ${p.nom} »`, p.ou, p.loin ? 'pas à la maison' : '', p.perime ? 'date passée' : ''].filter(Boolean).map((t) => html`, ${t}`)}`;
/** Sous l'étape qui s'en sert, là où on lit. */
const ouPrendre = (l: Trouve[], i: number) => html`${l.filter((t) => t.etape === i && (t.places.length || t.trousses.length)).map((t) => html`<div class="ou-prendre">${ico('sac')}<span>${t.places.length ? html`${t.m.nom} : ${t.places.map((p, n) => html`${n ? '; ' : ''}${enPlace(p, t.m.nom)}`)}` : html`${t.m.nom} : peut-être dans la trousse, ${t.trousses.map((p, n) => html`${n ? '; ' : ''}${enPlace(p, t.m.nom)}`)}`}</span></div>`)}`;
/** Après les gestes, jamais avant : ce qui n'est pas noté ne doit pas retarder les soins. */
function pasNote(l: Trouve[]): Brut {
  const m = l.filter((t) => !t.places.length);
  return m.length ? html`<h2>Pas noté dans ton inventaire</h2><p class="note">L’app connaît seulement ce que tu y as écrit.</p><ul class="liste">${m.map((t) => html`<li><button class="ligne" data-a="materiel-ajouter" data-v="${t.m.id}"><span>${t.m.nom}</span><small>Ajouter</small></button></li>`)}</ul>` : html``;
}
const gras = (t: string) => t.split('**').map((m, i) => (i % 2 ? html`<b>${m}</b>` : m));
/** Deux cases par rangée. Une image de manuel prend toute la largeur, comme la case qui resterait seule. */
const pleines = (images: boolean[]) => { const r: boolean[] = []; for (let i = 0; i < images.length; i++) { if (images[i] || i + 1 >= images.length || images[i + 1]) r.push(true); else { r.push(false, false); i++; } } return r; };
/** Une affiche : quelques mots sous chaque dessin. Le texte complet suit, replié. */
const vuePlanche = (p: Planche) => html`<p class="sous-planche">${gras(p.sous)}</p>${p.blocs.map((b) => html`<section class="bloc-planche">${b.titre ? html`<h2>${b.titre}</h2>` : ''}${b.usage ? html`<p>${gras(b.usage)}</p>` : ''}
    <div class="planche ${'col-' + b.colonnes}">${b.cases.map((c) => html`<figure>${imageLibre({ src: c.img, alt: c.alt })}${c.nom || c.mots ? html`<figcaption>${c.nom ? html`<h3>${c.nom}</h3>` : ''}${gras(c.mots)}</figcaption>` : ''}</figure>`)}</div>${b.alerte ? html`<p class="alerte-planche">${gras(b.alerte)}</p>` : ''}</section>`)}${p.pied ? html`<p class="pied-planche">${gras(p.pied)}</p>` : ''}`;
function vueGuide(id: string): Brut {
  const g = guide(id), mat = g ? materielDe(g) : [];
  const libres = IMAGES[id];
  // Un guide peut avoir une affiche, puis des étapes dessinées : l'affiche montre les premières étapes.
  const debut = g && DESSINS[id] ? g.etapes.length - DESSINS[id].length : 0;
  if (!g) return html`${entete('Guide introuvable', true)}<a class="bouton" href="#/guides">Voir tous les guides</a>`;
  return html`<article class="guide">${entete(g.titre, true)}${blocSinistre(id)}
    ${g.quand ? html`<p class="quand">${g.quand}</p>` : ''}${g.appel ? html`<p class="appel">${g.appel}</p>` : ''}
    ${g.outil === 'doses' ? html`<a class="bouton principal" href="#/famille">Noter une dose dans le carnet</a><p class="note">Choisis la personne. Le carnet est dans le coffre chiffré.</p>` : g.outil === 'pluie' ? html`<a class="bouton principal" href="#/outils/pluie">Calculer ce que mon toit donne</a>` : g.outil === 'signaux' ? boutonsSignaux() : g.outil ? html`<button class="principal metronome" data-a="metronome" aria-pressed="${!!metronome}">${metronome ? 'Arrêter le rythme' : 'Donner le rythme (110 par minute)'}</button>` : ''}
    ${libres?.avant ? html`<figure class="reconnaitre">${imageLibre(libres.avant)}<figcaption>${libres.avant.legende ?? ''}</figcaption></figure>` : ''}
    ${PLANCHES[g.id] ? html`${vuePlanche(PLANCHES[g.id])}${g.etapes.slice(0, debut).map((_, i) => ouPrendre(mat, i))}` : ''}
    ${DESSINS[g.id] ? html`${new Brut(DEFS)}${debut ? html`<h2>Avec ou sans bâche</h2>` : ''}<ol class="etapes-dessin planche col-2">${pleines(DESSINS[g.id].map((_, i) => !!libres?.etapes[i + debut])).map((plein, i) => html`<li class="${plein ? 'plein' : ''}">${libres?.etapes[i + debut] ? imageLibre(libres.etapes[i + debut]) : html`<svg class="dessin" viewBox="0 0 320 240" aria-hidden="true">${new Brut(DESSINS[g.id][i].svg)}</svg>`}<div><h3>${DESSINS[g.id][i].bref}</h3>${COURT[g.id][i] ? html`<p>${gras(COURT[g.id][i])}</p>` : ''}${ouPrendre(mat, i + debut)}</div></li>`)}</ol>` : PLANCHES[g.id] ? '' : html`<ol>${g.etapes.map((e, i) => html`<li><div>${e}${libres?.etapes[i] ? imageLibre(libres.etapes[i]) : ''}${ouPrendre(mat, i)}</div></li>`)}</ol>`}
    ${libres?.plus?.map((i) => html`<figure class="plus">${imageLibre(i)}<figcaption>${i.legende ?? ''}</figcaption></figure>`) ?? ''}
    <div id="mes-images" data-guide="${g.id}"></div>
    ${g.eviter ? html`<h2>À éviter</h2><ul class="eviter">${g.eviter.map((e) => html`<li>${e}</li>`)}</ul>` : ''}
    ${PLANCHES[g.id] || DESSINS[g.id] ? html`<details class="tout-lire"><summary>Tout lire</summary><ol>${g.etapes.map((e) => html`<li><div>${e}</div></li>`)}</ol></details>` : ''}
    ${g.savoir ? html`<h2>Bon à savoir</h2><ul>${g.savoir.map((e) => html`<li>${e}</li>`)}</ul>` : ''}
    ${pasNote(mat)}${liensSinistre(id)}
    <p class="source">${g.sources.length ? `D’après : ${g.sources.join('; ')}. Résumé, ne remplace pas une formation.` : 'Connaissances générales, sans source officielle. Fais valider ou pratique avant d’en dépendre.'}${libres ? ` ${libres.credit}` : ''}</p>
    <button class="large" data-a="image-ajouter" data-v="${g.id}">Ajouter mes images à ce guide</button>
    ${g.cat === 'soins' && aCroixRouge ? html`<button class="large" data-a="croix-rouge">Ouvrir l’app de la Croix-Rouge</button><p class="note">Elle s’ouvre à son accueil, pas sur ce sujet.</p>` : ''}</article>`;
}
let aCroixRouge = false;
const chercherCroixRouge = () => croixRouge.installee().then((x) => { if (x !== aCroixRouge) { aCroixRouge = x; if (route()[0] === 'guide') dessiner(true); } });
let adresses: string[] = [];
/** Les images de la personne, chargées après la page pour ne jamais retarder les gestes. */
async function mesImages() {
  const id = $('#mes-images')?.dataset.guide;
  adresses.forEach((u) => URL.revokeObjectURL(u)); adresses = [];
  if (!id) return;
  const l = await images.du(id).catch(() => []);
  const e = $('#mes-images');
  if (e?.dataset.guide !== id || !l.length) return;
  const vues = l.map((i) => URL.createObjectURL(i.image));
  adresses.push(...vues);
  e.innerHTML = html`<h2>Mes images</h2>${l.map((i, n) => html`<figure><img src="${vues[n]}" alt="Mon image ${n + 1}"><button data-a="image-effacer" data-v="${i.id}">Retirer</button></figure>`)}`.s;
}
function choisirImages(id: string) {
  const i = document.createElement('input');
  i.type = 'file'; i.accept = 'image/*'; i.multiple = true;
  i.addEventListener('change', async () => {
    try { await images.ajouter(id, [...(i.files ?? [])]); avis('Ajouté. Tes images restent sur ce téléphone.'); } catch (e) { avis((e as Error).message); }
    await mesImages(); $('#mes-images')?.scrollIntoView({ block: 'start' });
  });
  i.click();
}

// ------------------------------------------------------------------ Livres Kiwix
let tLivres: ReturnType<typeof setTimeout>;
function chercherDansLivres() {
  clearTimeout(tLivres);
  const q = recherche;
  if (q.trim().length < 3) return;
  tLivres = setTimeout(async () => {
    const l = await livres.chercher(q.trim()).catch(() => []);
    if (q !== recherche) return;
    dansLivres = { q, l };
    if ($('#resultats')) $('#resultats').innerHTML = resultats().s;
  }, 350);
}
function vueLivres(): Brut {
  if (!livres.disponible) return html`${entete('Livres', true)}${listeNotices()}<p class="vide">Les livres s’ouvrent seulement dans l’app installée sur Android.</p>`;
  const a = livres.liste, offres = CATALOGUE.filter((o) => !a.some((l) => l.id === o.id));
  const etat = (l: (typeof a)[number]) => l.etat === 'telechargement' ? `${taille((l.recus ?? 0) / 1048576)}${(l.total ?? 0) > 0 ? ` sur ${taille(l.total! / 1048576)}` : ''}`
    : l.etat === 'attente' ? 'En attente du réseau' : l.etat === 'verification' ? 'Vérification du fichier…' : l.etat === 'erreur' ? l.detail ?? 'Fichier abîmé ou effacé. Efface-le et recommence.' : l.perso ? 'Ton fichier' : taille((l.octets ?? 0) / 1048576);
  return html`${entete('Livres', true)}<p class="note">Livres Kiwix, lisibles sans réseau. La recherche des guides fouille aussi dedans.</p>${listeNotices()}
    ${a.length ? html`<h2>Sur ton téléphone</h2><ul class="liste zones">${a.map((l) => html`<li><button class="ligne" data-a="ouvrir-livre" data-v="${l.id}" ${l.etat === 'pret' ? '' : 'disabled'}><span><b>${l.titre}</b><small>${etat(l)}</small></span></button><button data-a="retirer-livre" data-v="${l.id}">${l.etat === 'pret' || l.etat === 'erreur' ? 'Effacer' : 'Annuler'}</button></li>`)}</ul>` : ''}
    ${offres.length ? html`<h2>À télécharger</h2><ul class="liste zones">${offres.map((o) => html`<li><span class="ligne"><span><b>${o.titre}</b><small>${o.desc}, ${taille(o.mo)}</small></span></span><button data-a="prendre-livre" data-v="${o.id}">Télécharger</button></li>`)}</ul>` : ''}
    <button data-a="ajouter-livre">Ouvrir un fichier .zim de mon téléphone</button>`;
}

// ------------------------------------------------------------------ Radio et météo
const ilYA = (t: number) => { const m = Date.now() - t; return m < 12e4 ? 'à l’instant' : `il y a ${duree(m)}`; };
const alertesActives = (m: Meteo) => m.alertes.filter((a) => !a.expire || a.expire > Date.now());
// ------------------------------------------------------------------ Inventaire
const quand = (d: string) => { const j = joursAvant(d); return j < 0 ? `Périmé depuis ${enJours(-j)}` : j === 0 ? 'Expire aujourd’hui' : `Expire dans ${enJours(j)}`; };
const besoinTexte = (l: Ligne) => { const u = l.e.unite ? ' ' + l.e.unite : ''; return `${l.etat === 'manque' ? `Il t’en faut ${nb(l.besoin)}${u}` : `Tu as ${nb(l.a)}${u} sur ${nb(l.besoin)}`}${l.e.note ? `. ${l.e.note}` : ''}`; };
const USAGES: [UsageEau, string][] = [['boire', 'Prête à boire'], ['traiter', 'À traiter avant de boire'], ['laver', 'Pour laver et la toilette seulement']];
const kilos = (g: number) => (g < 1000 ? `${nb(Math.round(g))} g` : `${nb(Math.round(g / 100) / 10)} kg`);
/** Ce qui change le calcul : volume total, usage de l'eau, congélateur, et ce qui ne se déplace pas. */
const detailArticle = (a: Article) => [
  a.format ? `${nb(Math.round(apport(a) * 10) / 10)} L en tout` : '',
  a.eau && a.eau !== 'boire' ? USAGES.find((u) => u[0] === a.eau)![1].toLocaleLowerCase('fr') : '',
  a.traite ? `traite ${nb(a.traite * a.qte)} L` : a.type === 'traitement' ? 'touche pour dire combien il traite' : '',
  a.gaz ? `${kilos(a.gaz * a.qte)} de gaz` : a.type === 'propane' ? 'touche pour dire la grosseur' : '',
  a.type === 'rechaud' ? (a.brule ? a.brule.map((c) => CARBURANTS.find((x) => x[0] === c)![1].toLocaleLowerCase('fr')).join(' ou ') : 'touche pour dire ce qu’il brûle') : '',
  a.conso ? `${nb(a.conso)} L à l’heure` : '',
  a.type === 'argent' && a.montant === undefined ? 'touche pour dire le montant' : '',
  a.sorte && a.sorte !== 'Autre' ? a.sorte : a.type === 'piles' && !a.sorte ? 'touche pour dire le format' : '',
  !a.taille ? '' : a.type === 'batterie' ? `${nb(enWh(a.taille))} Wh` : `${nb(a.taille)} ${mesureDe(a.type).taille?.unite ?? ''}`,
  a.parJour && mesureDe(a.type).parJour ? `${nb(Math.round(a.qte * a.parJour * 10) / 10)} ${mesureDe(a.type).parJour!.unite}, ${nb(a.parJour)} par jour` : '',
  a.gel ? 'au congélateur' : '',
  a.emporte === undefined || a.emporte >= a.qte || inventaire.contenant(endroit(a))?.genre === 'sac' ? '' : a.emporte ? `${nb(a.emporte)} sur ${nb(a.qte)} à emporter` : 'reste à la maison',
].filter(Boolean).join(', ').replace(/^./, (c) => c.toLocaleUpperCase('fr'));
const rangArticle = (a: Article, montrerOu = false) => html`<li class="article"><button class="ligne" data-a="article" data-v="${a.id}"><span><b>${a.nom}${marque({ a })}</b>${montrerOu ? html`<small>${inventaire.chemin(endroit(a))}</small>` : ''}${estNourriture(a.type) ? html`<small>${nb(Math.round(apport(a)))} kcal${a.kcal === undefined ? ', estimées. Touche pour préciser' : a.cuire ? ', à cuire' : ''}</small>` : ''}${detailArticle(a) ? html`<small>${detailArticle(a)}</small>` : ''}${a.expire ? html`<small class="${bientotPerime(a) ? 'alerte' : ''}">${quand(a.expire)}</small>` : ''}</span></button>
    ${a.type === 'argent' ? html`<b class="montant">${a.montant === undefined ? '' : argent.dire(a.montant)}</b></li>` : html`<button class="rond" data-a="moins" data-v="${a.id}" aria-label="Enlever 1 : ${a.nom}">−</button><b class="qte">${nb(a.qte)}<small>${estNourriture(a.type) || a.format ? '' : a.type === 'piles' ? unitePiles(a) : inventaire.essentiel(a.type)?.unite ?? ''}</small></b><button class="rond" data-a="plus" data-v="${a.id}" aria-label="Ajouter 1 : ${a.nom}">+</button></li>`}`;
/** Combien d'argent, et où. */
function blocArgent(): Brut | string {
  const l = argent.articles().filter((a) => a.montant !== undefined); if (!l.length) return '';
  const ou = [...new Set(l.map(endroit))];
  return html`<section class="phase argent"><h2>Argent comptant<small>${argent.dire(argent.total(l))}</small></h2>${ou.length > 1 ? html`<ul class="liste">${ou.map((id) => html`<li><a class="ligne" href="#/inventaire/${id}"><span>${inventaire.chemin(id)}</span><b>${argent.dire(argent.total(l.filter((a) => endroit(a) === id)))}</b></a></li>`)}</ul>` : ''}<button class="large" data-a="argent-voir">${argent.visible ? 'Cacher les montants' : 'Voir les montants'}</button></section>`;
}
/** Ce qui manque, par groupe : un groupe s'ouvre sur ses choses, avec le compte de chacune. */
const listeManque = (b: Bilan, dans = MAISON) => html`<div data-dans="${dans}">${grilleRayons(b, true)}</div>`;
const listeRemplacer = (l: Article[]) => (l.length ? html`<ul class="liste">${l.map((a) => html`<li><button class="ligne" data-a="article" data-v="${a.id}"><span><b>${a.nom}</b><small class="alerte">${quand(a.expire!)}${perime(a) ? '. Ne compte plus dans ta réserve' : ''}</small><small>${inventaire.chemin(endroit(a))}</small></span>${ico('suite')}</button><button class="renouveler" data-a="renouveler" data-v="${a.id}">Renouvelé</button></li>`)}</ul>` : '');
/** Une trousse : dans quoi elle est; un sac : où il est posé. */
const ouEst = (c: Contenant) => (c.dedans && inventaire.contenant(c.dedans) ? `Dans ${inventaire.chemin(c.dedans)}${c.ou ? `, ${c.ou}` : ''}` : '') || c.ou || points.find((p) => c.pos && distance(p, c.pos) < 5)?.nom || (c.pos ? 'Sur la carte' : '');
const aQui = (c: Contenant) => inventaire.proprietaire(c)?.nom ?? 'Toute la famille';
/** Un sac se lit d'un coup d'œil : à qui, où, prêt ou non. */
function ligneSac(c: Contenant): Brut {
  const n = inventaire.bilanSac(c, besoinsDuSac(c)).manquants.length, retard = prochaineVerif(c) <= Date.now(), ou = ouEst(c);
  return html`<li><a class="ligne" href="#/inventaire/${c.id}"><span><b>${c.nom}${marque({ sac: c })}</b><small class="${ou ? '' : 'alerte'}">${ou || 'Emplacement à noter'}</small><small>${aQui(c)}</small></span><span class="etat ${n || retard ? 'partiel' : 'ok'}">${retard ? 'À vérifier' : n ? `${n} à compléter` : 'Prêt'}</span></a></li>`;
}
/** Les besoins de santé restent dans le coffre : connus seulement quand il est ouvert. */
function besoinsDuSac(c: Contenant) {
  if (!coffre.ouvert) return undefined;
  const p = inventaire.proprietaire(c);
  return resumer({ ...coffre.besoins, personnes: p ? [p] : famille.personnes });
}
const litresDe = (f: { naphta: number; essence: number }) => [f.naphta ? `${nb(Math.round(f.naphta * 10) / 10)} L de naphta` : '', f.essence ? `${nb(Math.round(f.essence * 10) / 10)} L d’essence` : ''].filter(Boolean).join(' et ');
/** Ce qu'il faut brûler, dans ce que le réchaud accepte vraiment. */
const combustible = (besoin: number, f: { gaz: number; naphta: number; essence: number }) => { const froid = inventaire.froid() ? ', doublé pour le froid' : '', l = litresDe(f);
  return l ? ` et environ ${nb(Math.ceil((besoin / GAZ_PAR_LITRE) * 10) / 10)} L dans ton réchaud${froid}. Tu as ${l}${f.gaz ? `, plus ${kilos(f.gaz)} de gaz` : ''}` : ` et ${kilos(Math.ceil(besoin / 50) * 50)} de gaz${froid}. Tu en as ${kilos(f.gaz)}`; };
/** Ce qui dépend d'autre chose : eau et traitement, nourriture sèche et feu, congelé et génératrice. */
function vueLiens(): Brut {
  const s = inventaire.systeme(), c = inventaire.cuisson(), e = s.eau, r = inventaire.reglages, l: Brut[] = [], conseils = inventaire.conseils();
  const lien = (titre: string, mal: boolean, texte: Brut, type: string, action: string) => l.push(html`<li><button class="ligne" data-a="combler" data-v="${type}"><span><b>${titre}</b><small>${texte}</small>${mal ? html`<small class="alerte">${action}</small>` : ''}</span><span class="etat ${mal ? 'partiel' : 'ok'}">${mal ? 'À compléter' : 'Couvert'}</span></button></li>`);
  if (e.aTraiter) lien('Eau à traiter', e.perdus >= 1 && e.jours < r.jours, html`${nb(Math.round(e.aTraiter))} L notés.${e.traites ? ` ${nb(Math.round(e.traites))} L avec tes pastilles, ton filtre ou ta Javel.` : ''}${e.bouillis >= 1 ? ` ${nb(Math.round(e.bouillis))} L en les faisant bouillir.` : ''}${e.perdus >= 1 && e.jours >= r.jours ? ` ${nb(Math.round(e.perdus))} L de plus attendent un traitement.` : ''}`, 'traitement', `${nb(Math.round(e.perdus))} L restent impossibles à boire. Ajoute de quoi les traiter.`);
  else if (e.capacite) lien('Pastilles, filtre et Javel', false, html`De quoi traiter ${nb(Math.round(e.capacite))} L. Aucune eau à traiter n’est notée : ça servira si tu en trouves.`, 'traitement', '');
  if (c) {
    const besoin = c.gaz * (inventaire.froid() ? 2 : 1), reste = s.nourriture.crues > 0, crus = reste && s.nourriture.jours < r.jours;
    lien('Nourriture à cuire', crus, html`Pour ${enJours(Math.max(1, Math.round(c.jours)))} : ${nb(Math.max(1, Math.round(c.eau)))} L d’eau${s.feu.bois ? ', et ton bois pour le feu' : combustible(besoin, s.feu)}.${c.eauParPersonne > 2 ? ` Cette eau dépasse les 2 L par personne par jour prévus pour cuisiner et te laver.` : ''}${reste && !crus ? ` ${s.nourriture.joursCrus ? enJours(s.nourriture.joursCrus) : 'Un peu'} de nourriture de plus demanderait encore du combustible.` : ''}`, s.feu.naphta || s.feu.essence ? 'x-naphta' : 'propane',
      `${s.nourriture.joursCrus ? enJours(s.nourriture.joursCrus) : 'Une partie'} de nourriture sèche ${s.nourriture.joursCrus > 1 ? 'ne comptent pas' : 'ne compte pas'} : pas assez de feu pour la cuire.`);
  }
  const g = s.courant, gel = inventaire.articles.some((a) => a.gel);
  if (g.generatrice) lien('Génératrice et essence', !g.litres, html`${g.litres ? `${nb(Math.round(g.litres))} L : ${nb(Math.round(g.heures))} heures, soit ${enJours(Math.floor(g.jours))} à ${HEURES_JOUR} heures par jour.${gel ? ` Ton congelé tient ${enJours(Math.floor(g.jours + JOURS_CONGELE))}.` : ''}` : 'Aucune essence notée.'}`, 'essence', 'Sans essence, elle ne sert à rien.');
  else if (gel) lien('Congélateur', false, html`Sans génératrice, il compte pour ${enJours(JOURS_CONGELE)}.`, 'generatrice', '');
  return html`${l.length || s.flous.length ? html`<section class="phase"><h2>Ce qui dépend d’autre chose</h2><ul class="liste manque">${l}${s.flous.map((a) => html`<li><button class="ligne" data-a="article" data-v="${a.id}"><span><b>${a.nom}</b><small class="alerte">${a.type === 'traitement' ? 'Combien de litres peut-il traiter? Pas compté pour l’instant.' : a.type === 'rechaud' ? 'Il brûle quoi? Dis-le pour que ton combustible compte.' : a.type === 'propane' ? `Quelle grosseur? Comptée comme une petite de ${GAZ_PETITE} g.` : `Combien d’essence à l’heure? Comptée à ${CONSO} L.`}</small></span><span class="etat partiel">À préciser</span></button></li>`)}</ul></section>` : ''}
    ${conseils.length && inventaire.articles.length ? html`<section class="phase"><h2>Ce qui t’aiderait le plus</h2><ul class="liste manque">${conseils.map((x) => html`<li><button class="ligne" data-a="combler" data-v="${x.type}"><span><b>${x.nom}</b><small>${[['Eau', x.eau] as const, ['Nourriture', x.nourriture] as const].filter((g) => g[1] >= 0.25).map(([t, g]) => `${t} : ${enPlus(g)}`).join('. ')}</small></span>${ico('suite')}</button></li>`)}</ul><p class="note">Essayé dans ton inventaire réel, jusqu’à ton objectif de ${enJours(r.jours)}.</p></section>` : ''}`;
}
const enPlus = (n: number) => { const x = Math.round(n * 10) / 10; return `${nb(x)} ${x >= 2 ? 'jours' : 'jour'} de plus`; };
/** Trois réponses, parce qu'un chauffe-eau et cent kilos de riz ne partent pas avec toi. */
function previsions(b: Bilan): Brut {
  const r = inventaire.reglages, t = inventaire.tenirEnAuto(), n = Math.min(b.eau, b.nourriture);
  return html`<section class="chrono"><h2>Tu restes à la maison</h2><ul class="jauges">${jaugeJours('Eau', b.eau, r.jours)}${jaugeJours('Nourriture', b.nourriture, r.jours)}</ul>
      <p class="note">${n ? `Si tout coupe aujourd’hui, tu tiens jusqu’au ${jusquau(n)}. ${b.eau === b.nourriture ? '' : b.eau < b.nourriture ? 'L’eau manque en premier.' : 'La nourriture manque en premier.'}` : 'Note de l’eau et de la nourriture pour voir jusqu’à quand tu tiens.'}${b.laver ? ` ${nb(b.laver)} L servent à laver et à la toilette, pas à boire.` : ''}</p>
      ${famille.personnes.length ? '' : html`<div class="reglage"><span>Personnes</span><button class="rond" data-a="personnes" data-v="-1" aria-label="Une personne de moins">−</button><b class="qte">${r.personnes}</b><button class="rond" data-a="personnes" data-v="1" aria-label="Une personne de plus">+</button></div>`}
      <a class="ligne" href="#/famille"><span><b>Ma famille</b><small>${famille.personnes.length ? resumeFamille() : 'Âges et besoins particuliers, pour un calcul plus juste'}</small></span>${ico('suite')}</a>
      <div class="choix"><span>Objectif</span>${[3, 7, 14, 30].map((j) => html`<button data-a="objectif" data-v="${j}" aria-pressed="${r.jours === j}">${j} jours</button>`)}</div></section>
    ${inventaire.articles.length ? html`<section class="chrono"><h2>Tu pars en auto</h2><ul class="jauges">${jaugeJours('Eau à boire', t.eau, r.jours)}${jaugeJours('Nourriture', t.nourriture, r.jours)}</ul>
      <p class="note">${t.kg ? `Environ ${nb(t.kg)} kg d’eau et de nourriture à charger${t.sansPoids ? `, sans compter ${t.sansPoids} ${t.sansPoids > 1 ? 'aliments' : 'aliment'} dont le poids n’est pas noté` : ''}. ` : ''}${inventaire.depart() ? 'Compte tes sacs et ce que tu as mis à pied ou en voiture.' : 'Compte tes sacs et tout ce qui se déplace, tant que rien n’est mis « En voiture ».'}${enRoute(t)}</p></section>` : ''}`;
}
/** Ce que pastilles, filtre et feu changent une fois parti. */
const enRoute = (t: { enRoute: number; joursCrus: number; nourriture: number }) => { const f = inventaire.foyer(), j = Math.floor(t.enRoute / (f.personnes * EAU_A_BOIRE + f.eauEnPlus)); return `${j ? ` En chemin, tu peux traiter ${nb(t.enRoute)} L de plus : ${enJours(j)} d’eau si tu en trouves.` : ''}${t.joursCrus ? ` ${enJours(t.joursCrus)} de nourriture à cuire ne ${t.joursCrus > 1 ? 'comptent' : 'compte'} pas, faute de gaz.` : ''}`; };
const jaugesSacs = () => { const t = inventaire.tenirAvecSacs(); return html`<ul class="jauges">${jaugeJours('Eau à boire', t.eau, JOURS_SAC)}${jaugeJours('Nourriture', t.nourriture, JOURS_SAC)}</ul>${t.sansCuisson < t.nourriture ? html`<p class="note">Sans eau ni feu pour cuisiner, la nourriture dure ${enJours(t.sansCuisson)}.</p>` : ''}${enRoute(t) ? html`<p class="note">${enRoute(t).trim()}</p>` : ''}`; };
let cherche = '';
/** Ce qui est noté, puis de quoi l'ajouter : Simon cherchait « savon » ici et ne trouvait rien. */
const trouvailles = () => { const q = motsDe(cherche), l = inventaire.articles.filter((a) => { const t = normaliser(a.nom + ' ' + `${inventaire.essentiel(a.type)?.nom ?? ''} ${chose(a.type)?.mots ?? ''}`); return q.every((m) => t.includes(m)); }); if (!q.length) return html``; ajout = { dans: MAISON };
  return html`${l.length ? html`<ul class="liste">${l.map((a) => rangArticle(a, true))}</ul>` : html`<p class="vide">Tu n’as rien noté sous ce nom.</p>`}<h2>Ajouter</h2>${trouverAjout(cherche, MAISON, bilanDe(MAISON))}`; };
function vueSacs(): Brut {
  const l = inventaire.grandsSacs();
  return html`${entete('Mes sacs', true)}${l.length ? html`<ul class="liste">${l.map(ligneSac)}</ul><h2>Tous les sacs ensemble</h2>${jaugesSacs()}<p class="note">Pour ${inventaire.foyer().personnes > 1 ? `${inventaire.foyer().personnes} personnes` : '1 personne'}, à ${EAU_A_BOIRE} L d’eau à boire par jour chacun.</p>` : html`<p class="vide">Aucun sac noté. Crées-en un pour chaque personne, avec ce qu’il contient et où il est rangé.</p>`}
    <button class="${l.length ? 'large' : 'principal large'}" data-a="contenant" data-c="sac">Ajouter un sac</button>`;
}
const kgSac = (l: Article[]) => Math.round(l.reduce((s, a) => s + (poidsArticle(a) ?? 0), 0) * 10) / 10;
function vueContenant(id: string, quoi?: string): Brut {
  const c = inventaire.contenant(id);
  if (!c) return html`${entete('Introuvable', true)}<a class="bouton" href="#/inventaire">Voir l’inventaire</a>`;
  const l = inventaire.dans(id), tout = inventaire.tout(id), boites = inventaire.contenus(id), sac = c.genre === 'sac', grand = inventaire.sacDe(id), seul = grand === c, b = sac && seul ? inventaire.bilanSac(c, besoinsDuSac(c)) : null, p = inventaire.proprietaire(c), ou = ouEst(c);
  if (quoi === 'manque' && b) return manqueAuSac(id, c, b, p);
  return html`${entete(c.nom, true)}
    ${quoi ? '' : sac || ou || c.pos ? html`<section class="chrono fiche-sac">${sac ? html`<p>${aQui(c)}</p>` : ''}<p class="ou">${ou || 'Emplacement à noter'}</p>${sac && kgSac(tout) ? html`<p>Eau et nourriture : ${nb(kgSac(tout))} kg</p>` : ''}${seul ? html`<p class="${prochaineVerif(c) <= Date.now() ? 'alerte' : 'note'}">Vérifié ${ilYA(c.verifie)}</p>` : ''}
      ${c.pos ? html`<a class="bouton" href="#/carte/voir/${c.pos.lat.toFixed(6)},${c.pos.lon.toFixed(6)}/${encodeURIComponent(c.nom)}">${ico('carte')}Voir sur la carte</a>` : ''}</section>` : ''}${sac && seul && !quoi ? caseDuSac(c) : ''}
    ${quoi ? html`<h2>${CATEGORIES.find((x) => x.id === quoi)?.nom ?? ''}</h2><div class="carreaux">${l.filter((a) => categorieDe(a.type).id === quoi).map((a) => tuile({ a }, false))}</div>`
      : html`${boites.length ? html`<div class="carreaux">${boites.map(tuileContenant)}</div>` : ''}${l.length > MAX_CHOSES ? grille(CATEGORIES.map((x) => ({ x, n: l.filter((a) => categorieDe(a.type) === x).length })).filter((g) => g.n).map(({ x, n }) => ({ p: x.p, n: x.nom, h: `#/inventaire/${id}/${x.id}`, ton: x.ton, info: `${n} ${n > 1 ? 'choses' : 'chose'}` })), 'outil') : tuilesChoses(l)}${l.length || boites.length ? '' : html`<p class="vide">Rien de noté ici.</p>`}`}
    <div class="deux"><button class="principal" data-a="aliment" data-c="${id}">Ajouter à manger</button><button class="principal" data-a="article" data-c="${id}">Ajouter autre chose</button>
    ${id === MAISON ? '' : html`<button data-a="boite" data-v="${id}">${sac ? 'Mettre une trousse' : 'Mettre un sac'}</button>`}<button data-a="contenant" data-v="${id}">Modifier ${sac ? 'ce sac' : 'ce lieu'}</button>
    ${b ? html`<a class="bouton" href="#/inventaire/${id}/manque">${b.manquants.length ? `Il manque ${b.manquants.length} ${b.manquants.length > 1 ? 'choses' : 'chose'}` : 'Rien ne manque'}</a><button data-a="sac-verifie" data-v="${id}">Tout est vérifié</button>` : ''}</div>
    ${sac && !seul && grand ? html`<a class="ligne seule" href="#/inventaire/${grand.id}"><span>Ce qui manque et la vérification<small>Avec tout le reste de ${grand.nom}</small></span>${ico('suite')}</a>` : ''}`;
}
/** Au-delà, un endroit s'ouvre sur ses catégories plutôt que sur une longue page. */
const MAX_CHOSES = 6;
function manqueAuSac(id: string, c: Contenant, b: Bilan, p?: Personne): Brut {
  return html`${entete(c.nom, true)}<section class="phase"><h2>${b.manquants.length ? 'Ce qui manque' : 'Rien ne manque'}<small>${b.lignes.length - b.manquants.length} sur ${b.lignes.length} en place</small></h2>${listeManque(b, id)}</section>
      <p class="note">Pour ${enJours(JOURS_SAC)}${p ? `, selon l’âge de ${p.nom}` : ''}.${famille.special.liste.length ? coffre.ouvert ? ' Ce que tu notes ici se lit sans le coffre.' : ' Ouvre le coffre pour voir aussi les besoins de santé dans cette liste.' : ''}</p>${famille.special.liste.length && !coffre.ouvert ? html`<a class="bouton" href="#/coffre">Ouvrir le coffre</a>` : ''}
      ${c.ignores?.length ? html`<h2>Pas dans ce sac</h2><ul class="liste">${c.ignores.map((i) => html`<li><button class="ligne" data-a="reprendre" data-v="${i}" data-c="${id}"><span>${inventaire.essentiel(i)?.nom ?? 'Autre'}</span><small>Remettre</small></button></li>`)}</ul>` : ''}`;
}
/** Cave, garde-robe, sac : tous des contenants. */
const tuileContenant = (c: Contenant) => {
  const sac = c.genre === 'sac', n = inventaire.tout(c.id).length, grand = sac && inventaire.sacDe(c.id) === c, tard = grand && prochaineVerif(c) <= Date.now();
  return html`<a class="carreau ton-${sac ? 'route' : 'reserve'}" href="#/inventaire/${c.id}">${grand ? marque({ sac: c }) : ''}${picto(sac ? 'sacs' : c.id === MAISON ? 'a-la-maison' : 'inv-endroits')}<b>${c.nom}</b><small class="${tard ? 'manque' : ''}">${tard ? 'À vérifier' : n ? `${n} ${n > 1 ? 'choses' : 'chose'}` : 'Vide'}</small></a>`;
};
/** Ce qu'on lit sous une chose : ce qui presse d'abord, sinon combien. */
function infoChose(a: Article): { t: string; alerte?: boolean } {
  if (a.expire && bientotPerime(a)) return { t: quand(a.expire), alerte: true };
  if ((a.type === 'argent' && a.montant === undefined) || (a.type === 'piles' && !a.sorte)) return { t: 'À préciser', alerte: true };
  if (a.type === 'argent') return { t: argent.dire(a.montant!) };
  if (a.format) return { t: `${nb(Math.round(apport(a) * 10) / 10)} L` };
  if (a.parJour && mesureDe(a.type).parJour) return { t: a.qte < 1 ? 'Moins d’un jour' : enJours(Math.floor(a.qte)) };
  return { t: a.qte === 1 ? '' : `× ${nb(a.qte)}` };
}
/** Dans la petite feuille d'une chose : la quantité à changer d'un toucher, et ce qu'il faut en savoir. */
const detailChose = (a: Article) => html`<ul class="liste">${rangArticle(a)}</ul>${a.posologie ? html`<p id="posologie-dite"><b>${direPosologie(a.posologie)}</b></p>` : ''}${aPosologie(a.type) ? html`<button class="large" data-a="jen-ai-pris" data-v="${a.id}">J’en ai pris</button>` : ''}`;

/** Une catégorie de la roue : ce que j'ai, peu importe où c'est rangé, puis de quoi en ajouter. */
function vueCategorie(id: string, b: Bilan): Brut {
  const c = CATEGORIES.find((x) => x.id === id) ?? CATEGORIES[0], l = inventaire.articles.filter((a) => categorieDe(a.type) === c), cs = casesDe(c.id, b);
  return html`${entete(c.nom, true)}${c.id === 'garder' ? blocArgent() : ''}<div data-dans="${MAISON}">${cs.map(({ r, n }) => html`${cs.length > 1 ? html`<h2>${r.nom}</h2>` : ''}<div class="carreaux">${l.filter((a) => caseDuType(a.type) === r.id).map((a) => tuile({ a }))}<button class="carreau ajout" data-a="ajout-rayon" data-v="${r.id}">${picto('ajouter')}<b>Ajouter</b>${n ? html`<small class="manque">${n > 1 ? `${n} manquent` : '1 manque'}</small>` : ''}</button></div>`)}</div>`;
}
function vueInventaire(id?: string, quoi?: string): Brut {
  const b = inventaire.bilan(), r = inventaire.reglages, f = inventaire.foyer(), sacs = inventaire.grandsSacs(), vieux = inventaire.aRemplacer();
  if (id === 'categorie') return vueCategorie(quoi ?? '', b);
  if (id === 'endroits') return html`${entete('Mes endroits', true)}<div class="carreaux">${[...inventaire.lieux(), ...sacs].map(tuileContenant)}</div><div class="deux"><button data-a="contenant" data-c="lieu">Ajouter un lieu</button><button data-a="contenant" data-c="sac">Ajouter un sac</button></div>`;
  if (id === 'chercher') return html`${entete('Chercher', true)}<input id="cherche" type="search" placeholder="Où est… lampe, piles, eau" aria-label="Chercher dans l’inventaire" value="${cherche}" autocomplete="off"><div id="trouvailles">${trouvailles()}</div>`;
  if (id === 'tenir') return html`${entete('Combien je tiens', true)}${previsions(b)}${sacs.length ? html`<section class="chrono"><h2>Tu pars à pied, avec tes sacs</h2>${jaugesSacs()}</section>` : ''}${resumeVehicules()}
    <p class="note">Par jour, il te faut ${nb(Math.round(eauParJour(f) * 10) / 10)} L d’eau et ${nb(Math.round(kcalParJour(f)))} kcal. C’est 2 200 kcal par adulte peu actif : compte davantage pour marcher ou travailler dans le froid. Les calories des aliments viennent du Fichier canadien sur les éléments nutritifs, 2015, de Santé Canada. L’eau sert à boire, cuisiner et se laver : 4 litres chacun, enfants compris. Les sacs comptent aussi à la maison, sauf ceux que tu gardes ailleurs.</p>`;
  if (id === 'remplacer') return html`${entete('À remplacer', true)}${vieux.length ? listeRemplacer(vieux) : html`<p class="vide">Rien n’expire bientôt.</p>`}`;
  if (id === 'manque') {
    const ecartes = inventaire.essentiels().filter((e) => r.ignores.includes(e.id));
    return html`${entete('Ce qui manque', true)}${b.manquants.length ? html`<section class="phase"><h2>À la maison<small>${b.lignes.length - b.manquants.length} sur ${b.lignes.length} en place</small></h2>${listeManque(b)}</section>` : html`<p class="note">Rien ne manque à la maison pour ${enJours(r.jours)}.</p>`}
      ${vueLiens()}${ecartes.length ? html`<h2>Pas pour toi</h2><ul class="liste">${ecartes.map((e) => html`<li><button class="ligne" data-a="reprendre" data-v="${e.id}"><span>${e.nom}</span><small>Remettre</small></button></li>`)}</ul>` : ''}
      <p class="note">Liste tirée de Québec.ca et de Canada.ca, avec quelques ajouts.</p>`;
  }
  if (id) return vueContenant(id, quoi);
  const j = Math.min(b.eau, b.nourriture);
  return html`<a class="tiens ${j < r.jours ? 'court' : ''}" href="#/inventaire/tenir"><span>À la maison, tu tiens</span><b>${j >= 1 ? enJours(j) : 'moins d’un jour'}</b>${ico('suite')}</a>
    <div class="roue-page">${roue({ id: 'inventaire', nom: 'Inventaire', p: 'reserve', ton: 'reserve', choix: CATEGORIES.map((c) => ({ p: c.p, n: c.nom, ton: c.ton, h: `#/inventaire/categorie/${c.id}` })) }, mode, () => false, () => 0)}</div>
    <div class="carreaux outils-inv">${([['ajouter', 'Ajouter', '', 0], ['chercher', 'Chercher', '#/inventaire/chercher', 0], ['inv-part', 'Ce qui part', '#/depart/ranger/pied', 0], ['inv-endroits', 'Mes endroits', '#/inventaire/endroits', 0], ['inv-manque', 'Ce qui manque', '#/inventaire/manque', b.manquants.length], ['inv-remplacer', 'À remplacer', '#/inventaire/remplacer', vieux.length]] as const).map(([p, n, h, k]) => { const x = html`${picto(p)}<b>${n}</b>${k ? html`<i>${k}</i>` : ''}`; return h ? html`<a href="${h}">${x}</a>` : html`<button data-a="article">${x}</button>`; })}</div>`;
}
/** Mettre un contenant dans celui-ci : un qui existe déjà, ou un neuf en un toucher. */
function feuilleBoite(id: string) {
  const v = inventaire.contenant(id)!, l = inventaire.contenants.filter((c) => c.dedans !== id && inventaire.peutAller(c).includes(v));
  feuille(html`<h2>Mettre dans ${v.nom}</h2>${l.length ? html`<h3>Déjà noté</h3><ul class="liste">${l.map((c) => html`<li><button class="ligne" data-a="ranger" data-v="${c.id}" data-c="${id}"><span><b>${c.nom}</b><small>${ouEst(c) || 'Maison'}</small></span>${ico('suite')}</button></li>`)}</ul>` : ''}
    <h3>Nouveau</h3><div class="choix">${['Trousse de premiers soins', 'Cuisine', 'Hygiène', 'Outils', 'Vêtements'].map((n) => html`<button data-a="boite-neuve" data-v="${n}" data-c="${id}">${n}</button>`)}<button data-a="contenant" data-c="sac" data-dedans="${id}">Autre nom</button></div>`);
}
function feuilleContenant(genre: Contenant['genre'], c?: Contenant, dedans = c?.dedans) {
  const sac = genre === 'sac', noms = sac ? inventaire.lieux().map((l) => l.nom) : [], vers = inventaire.peutAller({ genre, id: c?.id }), d = vers.find((v) => v.id === dedans);
  feuille(html`<h2>${c ? 'Modifier' : sac ? 'Ajouter un sac' : 'Ajouter un lieu'}</h2><form id="contenant" data-id="${c?.id ?? ''}" data-genre="${genre}">
    <label>Nom<input name="nom" required maxlength="40" value="${c?.nom ?? ''}" placeholder="${sac ? 'Mon sac d’évacuation, trousse' : 'Cave, auto, chalet'}"></label>
    ${vers.length && c?.id !== MAISON ? html`<label>Rangé dans<select name="dedans"><option value="">Aucun autre contenant</option>${vers.map((v) => html`<option value="${v.id}" data-genre="${v.genre}" ${v === d ? 'selected' : ''}>${inventaire.chemin(v.id)}</option>`)}</select></label>` : ''}
    <div data-sans="sac" ${d?.genre === 'sac' ? 'hidden' : ''}>${sac ? html`<label>À qui<select name="a"><option value="">Toute la famille</option>${famille.personnes.map((p) => html`<option value="${p.id}" ${p.id === c?.a ? 'selected' : ''}>${p.nom}</option>`)}</select></label>${famille.personnes.length ? '' : html`<p class="note">Remplis <a href="#/famille">Ma famille</a> pour dire à qui est chaque sac.</p>`}` : ''}</div>
    <label>${sac ? 'Où il se trouve' : 'Précision, si tu veux'}<input name="ou" maxlength="80" list="lieux-connus" value="${c?.ou ?? ''}" placeholder="${d ? 'Poche du devant' : sac ? 'Garde-robe de l’entrée' : 'Tablette du fond'}"></label><datalist id="lieux-connus">${noms.map((n) => html`<option value="${n}"></option>`)}</datalist>
    <div data-sans="tout" ${d ? 'hidden' : ''}><label>Sur la carte<select name="p"><option value="">Pas de point</option>${c?.pos ? html`<option value="meme" selected>Point déjà choisi</option>` : ''}${gps.fix ? html`<option value="ici">Où je suis maintenant</option>` : ''}${points.map((x) => html`<option value="${x.id}">${x.nom}</option>`)}</select></label>
    ${c?.id === MAISON ? '' : html`<label class="case"><input type="checkbox" name="loin" ${c?.loin ? 'checked' : ''}><span>Pas à la maison, comme au chalet ou au travail</span></label>`}</div>
    <button class="principal">Enregistrer</button></form>
    ${c && c.id !== MAISON ? html`<button class="discret" data-a="effacer-contenant" data-v="${c.id}">${sac ? 'Effacer ce sac' : 'Effacer ce lieu'}${inventaire.tout(c.id).length || inventaire.contenus(c.id).length ? `, garder son contenu ${c.dedans && inventaire.contenant(c.dedans) ? `dans ${inventaire.contenant(c.dedans)!.nom}` : 'à la maison'}` : ''}</button>` : ''}`);
}
const choixContenant = (choisi: string) => html`${[...inventaire.sacs(), ...inventaire.lieux()].map((c) => html`<option value="${c.id}" ${c.id === choisi ? 'selected' : ''}>${inventaire.chemin(c.id)}</option>`)}`;
/** L'autorisation est demandée au moment où elle sert, pas à l'ouverture de l'app. */
async function avisRappel(debut: string) {
  await rappel.suivre();
  if (!rappel.disponible) avis(`${debut} L’app te dira ici de le revérifier dans 6 mois.`);
  else avis(await rappel.permettre() ? `${debut} Ton téléphone t’avisera dans 6 mois pour le vérifier.` : `${debut} Les avis sont bloqués : le rappel sera seulement sur l’accueil.`);
}
function feuilleDeplacer(a: Article) {
  const autres = [...inventaire.sacs(), ...inventaire.lieux()].filter((c) => c.id !== endroit(a));
  feuille(html`<h2>Déplacer ${a.nom}</h2><form id="deplacer" data-id="${a.id}"><label>Vers<select name="vers">${autres.map((c) => html`<option value="${c.id}">${inventaire.chemin(c.id)}</option>`)}</select></label>
    <label>${a.montant === undefined ? `Combien, sur ${nb(a.qte)}` : `Combien de dollars, sur ${nb(a.montant)}`}<input name="qte" inputmode="decimal" autocomplete="off" required value="${nb(a.montant ?? a.qte)}"></label><button class="principal">Déplacer</button></form>`);
}
// ------------------------------------------------------------------ Lieux utiles
const cadreLieux = () => gps.fix ?? dest();
function vueLieux(): Brut {
  const c = cadreLieux();
  return html`${entete('Lieux utiles', true)}<div id="lieux"><p class="note">${c ? 'Recherche dans tes cartes…' : 'Je ne sais pas où tu es. Localise-toi, puis reviens ici.'}</p></div>${c ? '' : html`<button class="principal large" data-a="gps">Me localiser</button>`}`;
}
let rechercheLieux = 0;
async function chercherLieux() {
  const c = cadreLieux(), moi = ++rechercheLieux; if (!c) return;
  const ici = () => moi === rechercheLieux && route()[0] === 'lieux';
  const montrer = (t: Trouves, fini: boolean) => { if (ici()) $('#lieux').innerHTML = listeLieux(t, c, fini).s; };
  const { trouves, tuiles } = await lieuxProches(c, (t) => montrer(t, false), ici);
  if (tuiles) montrer(trouves, true);
  else if (ici()) $('#lieux').innerHTML = html`<p class="note">Aucune carte détaillée de ce coin sur ton téléphone. Télécharge la zone pendant que tu as du réseau.</p><a class="bouton principal large" href="#/carte/zones">Télécharger la zone</a>`.s;
}
function listeLieux(t: Trouves, c: Pos, fini: boolean): Brut {
  return html`<p class="note">Autour de ${gps.fix ? (estRecent(gps.fix) ? 'toi' : `ta position ${ilYA(gps.fix.temps)}`) : 'ta destination'}, d’après tes cartes téléchargées. Un lieu peut être fermé ou avoir déménagé.${fini ? '' : ' Recherche…'}</p>
    ${GENRES_LIEUX.map((g) => { const l = t.get(g.id)!; return html`<section class="phase"><h2>${g.nom}</h2>${g.note ? html`<p class="note">${g.note}</p>` : ''}${l.length ? html`<ul class="liste">${l.map((x) => html`<li><a class="ligne" href="#/carte/voir/${x.lat.toFixed(6)},${x.lon.toFixed(6)}/${encodeURIComponent((x.nom || g.nom).slice(0, 40))}/${x.genre}"><span><b>${x.nom || 'Sans nom'}</b><small>${fmtDistance(x.metres)} au ${direction(cap(c, x))}</small></span>${ico('suite')}</a></li>`)}</ul>` : html`<p>${fini ? 'Rien dans tes cartes.' : '…'}</p>`}</section>`; })}`;
}

// ------------------------------------------------------------------ Trajet
function vueTrajet(): Brut {
  const l = trace.points, cours = trace.actif || l.length > 0;
  const suivi = (id: string) => trace.retour === id ? html`<button data-a="trajet-retour" data-v="">Arrêter le retour</button>` : html`<button class="principal" data-a="trajet-retour" data-v="${id}">Revenir sur mes pas</button>`;
  return html`${entete('Trajet', true)}
    ${cours ? html`<section class="ici"><p class="grand">${fmtDistance(longueur(l))}</p><p>${trace.actif ? 'Enregistrement en cours' : 'En pause'}${l.length ? `, commencé ${ilYA(l[0][0])}` : '. En attente du signal GPS'}</p></section>
      <div class="deux">${l.length > 1 ? suivi('cours') : ''}${l.length > 1 ? html`<a class="bouton" href="#/carte/trajet/cours">${ico('carte')}Voir</a>` : ''}${trace.actif ? html`<button data-a="trajet-pause">Mettre en pause</button>` : html`<button data-a="trajet-debut">Reprendre</button>`}<button data-a="trajet-jeter">Jeter</button></div>
      ${l.length > 1 ? html`<form id="trajet-garder"><label>Terminer et garder sous ce nom<input name="nom" required maxlength="40" placeholder="Sentier du chalet"></label><button>Garder ce trajet</button></form>` : ''}`
    : html`<p>Note ton chemin en marchant. Si tu te perds, la flèche de l’accueil te ramène par où tu es passé.</p><button class="principal large" data-a="trajet-debut">Commencer</button>`}
    <p class="note">${surWeb ? 'Dans cette version, garde l’app ouverte et l’écran allumé : le téléphone coupe le GPS des sites quand il se verrouille.' : 'Continue écran éteint, avec un avis dans la barre du haut. Le GPS use la pile : garde une pile externe pour une longue marche.'}</p>
    ${trace.gardes.length ? html`<h2>Trajets gardés</h2>${trace.gardes.map((t) => html`<details class="region"><summary>${t.nom}</summary><p>${fmtDistance(longueur(t.points))}, ${heure(t.points[0][0])}</p><div class="deux">${suivi(t.id)}<a class="bouton" href="#/carte/trajet/${t.id}">${ico('carte')}Voir</a><button data-a="trajet-effacer" data-v="${t.id}">Effacer</button></div></details>`)}` : ''}`;
}

// ------------------------------------------------------------------ Plan familial
const telephones = (t: string) => new Brut(html`${t}`.s.replace(/\+?\d[\d ().-]{6,}\d/g, (n) => `<a href="tel:${n.replace(/[^\d+]/g, '')}">${n}</a>`));
const aRdv = (t: number) => { const d = new Date(t); return `${d.getDate() === new Date().getDate() ? '' : 'demain à '}${ecrireHeures([d.getHours() * 60 + d.getMinutes()])}`; };
function blocRadio(p: Plan): Brut {
  const t = prochainRdv(p.radioHeures); if (!t && !p.radioCanal) return html``;
  const mis = pref<number>('rdvRadio', 0) === t;
  return html`<h2>Rendez-vous radio</h2><p class="texte-piece"><b>${p.radioCanal || 'Canal à choisir'}</b>${p.radioHeures ? `\nÀ ${p.radioHeures}` : ''}${t ? `\nProchain : ${t < Date.now() ? 'maintenant' : aRdv(t)}` : ''}</p>
    ${t && t > Date.now() && signaux.avisPossible ? html`<button data-a="rdv-radio" data-v="${mis ? 0 : t}">${mis ? 'Annuler l’avis' : 'M’avertir au prochain'}</button>` : ''}
    <p class="note">Personne au rendez-vous? Réessaie au suivant, avant de partir à sa recherche. Un walkie-talkie porte souvent à 1 ou 2 km en ville, plus loin d’une hauteur.</p>`;
}
function vuePlan(sous?: string): Brut {
  const p = plan.lire();
  if (sous === 'modifier' || !plan.existe()) return html`${entete('Plan familial', true)}
    <p class="note">Remplis-le avec toute la famille, puis envoie-le à chaque téléphone. Il reste lisible sans mot de passe, pour que tes proches puissent s’en servir.</p>
    ${plan.existe() ? '' : html`<button class="large" data-a="plan-coller">J’ai reçu un plan, le coller ici</button>`}
    <form id="plan"><h2>Où se retrouver</h2>${RDV.map((t, i) => html`<label>${i + 1}. ${t}<input name="r${i}" maxlength="120" value="${p.rdv[i].texte}" placeholder="${['Le gros érable du voisin', 'La bibliothèque', 'Chez grand-maman'][i]}"></label>
      <label>Sur la carte<select name="p${i}"><option value="">Pas de point</option>${p.rdv[i].pos ? html`<option value="meme" selected>Point déjà choisi</option>` : ''}${points.map((x) => html`<option value="${x.id}">${x.nom}</option>`)}</select></label>`)}
      <h2>Qui appeler</h2><label>Personne hors de la région, que tout le monde appelle<input name="hors" maxlength="60" value="${p.hors}"></label><label>Son numéro<input name="horsTel" maxlength="30" inputmode="tel" value="${p.horsTel}"></label>
      <label>Autres contacts, un par ligne avec le numéro<textarea name="contacts" rows="4" maxlength="500">${p.contacts}</textarea></label>
      <label>Enfants : école, garderie, qui va les chercher<textarea name="enfants" rows="3" maxlength="500">${p.enfants}</textarea></label>
      <label>Si on ne peut pas se joindre<textarea name="consigne" rows="3" maxlength="500" placeholder="On va au point 2 à midi et à 18 h">${p.consigne}</textarea></label>
      <h2>Rendez-vous radio</h2><p class="note">Pour des walkies-talkies ou MeshCore. Chacun allume sa radio aux mêmes heures, écoute 10 minutes, puis l’éteint. Les piles durent beaucoup plus longtemps.</p>
      <label>Canal et code<input name="radioCanal" maxlength="60" value="${p.radioCanal}" placeholder="Canal 5, sans code"></label><label>Heures d’écoute<input name="radioHeures" maxlength="120" value="${p.radioHeures}" placeholder="8 h, 12 h, 20 h"></label><button class="principal">Enregistrer le plan</button></form>`;
  const bloc = (t: string, v: string) => (v ? html`<h2>${t}</h2><p class="texte-piece">${telephones(v)}</p>` : '');
  return html`${entete('Plan familial', true)}
    <h2>Où se retrouver</h2><ol class="rdv">${p.rdv.map((r, i) => (r.texte || r.pos ? html`<li><span><small>${RDV[i]}</small><b>${r.texte || 'Point sur la carte'}</b></span>${r.pos ? html`<button data-a="plan-aller" data-v="${i}">Y aller</button>` : ''}</li>` : html`<li class="note"><span><small>${RDV[i]}</small>À choisir</span></li>`))}</ol>
    ${p.hors || p.horsTel ? html`<h2>Tout le monde appelle</h2><p class="texte-piece">${p.hors} ${telephones(p.horsTel)}</p>` : ''}
    ${bloc('Contacts', p.contacts)}${bloc('Enfants', p.enfants)}${bloc('Si on ne peut pas se joindre', p.consigne)}${blocRadio(p)}
    <div class="deux"><button class="principal" data-a="plan-partager">${ico('envoyer')}Envoyer</button><a class="bouton" href="#/plan/modifier">Modifier</a></div><button class="discret" data-a="plan-coller">Coller un plan reçu</button>
    <p class="note">Modifié ${ilYA(p.change)}. Un texto passe souvent quand un appel ne passe plus.</p>`;
}

// ------------------------------------------------------------------ Mes proches
/** Codes QR qui défilent à l'écran, et caméra qui les lit. Ils survivent à un redessin de la page. */
let defile: { l: boolean[][][]; i: number; foyer: boolean } | null = null, viseur: { video: HTMLVideoElement; arreter: () => void } | null = null, lecture = new Assembleur();
let veille: WakeLockSentinel | null = null;
const garderAllume = (oui: boolean) => { if (oui) void navigator.wakeLock?.request('screen').then((v) => { if (defile || viseur) veille = v; else void v.release(); }).catch(() => {}); else { void veille?.release().catch(() => {}); veille = null; } };
const finQr = () => { defile = null; viseur?.arreter(); viseur = null; garderAllume(false); };
setInterval(() => { const c = $<HTMLCanvasElement>('#qr-defile'); if (!defile || !c) return; tracer(c, defile.l[defile.i]); defile.i = (defile.i + 1) % defile.l.length; }, 220);
async function lireCamera() {
  lecture = new Assembleur();
  let occupe = false;
  const v = await viser((o) => {
    if (occupe) return;
    const tout = lecture.ajouter(o), b = $('#qr-compte');
    if (b) b.textContent = lecture.lus < lecture.total ? `${lecture.lus} sur ${lecture.total}. Garde le code dans le carré.` : 'Reçu.';
    if (!tout) return;
    occupe = true;
    void partage.lireQr(tout).then((r) => { finQr(); recu = r; navigator.vibrate?.(80); dessiner(); }).catch((e) => { finQr(); dessiner(); avis((e as Error).message); });
  });
  if (route()[1] !== 'recevoir') { v.arreter(); return; }
  viseur = v; garderAllume(true); dessiner();
}
/** Un message Messenger accepte environ 20 000 caractères. Au-delà, le partage part en fichier. */
const MAX_MESSAGE = 15000;
const enMessage = (t: string) => `Mon setup Survie, chiffré. Garde le doigt sur ce message, touche Copier, puis dans Survie : Mes proches, Recevoir, Coller le message.\nPas encore Survie (Android)? ${LIEN}\n\n${t}`;
/** Partage arrivé, pas encore déchiffré. */
let arrive: string | null = null;
async function ouvrirPartage(t: string) {
  if (!estPartage(t)) throw new Error('Ce n’est pas un partage de Survie. Copie tout le message, jusqu’au bout.');
  if (t.length > 20e6) throw new Error('C’est trop gros pour être un partage de Survie.');
  arrive = t; recu = null;
  const code = partage.codeFoyer();
  // Le code de la maison est déjà connu si les deux téléphones ont échangé une fois.
  if (code) try { recu = await partage.lire(t, code); arrive = null; } catch { /* un autre code : on le demande */ }
  dessiner();
}
let codeMontre: { code: string; foyer: boolean } | null = null, recu: { p: Paquet; f: Fusion } | null = null;
const suite = (h: string, t: string, sous: string) => html`<li><a class="ligne" href="${h}"><span><b>${t}</b><small>${sous}</small></span>${ico('suite')}</a></li>`;
/** Qui a besoin d'aide passe en premier, puis qui ne donne plus signe. */
const GRAVITE = (n: Nouvelles | null) => (!n ? 0 : n.e === 'aide' ? 4 : n.e !== 'ok' ? 3 : enRetard(n) ? 2 : 1);
function vueMesProches(sous?: string, arg?: string): Brut {
  if (sous === 'position' || sous === 'etat') return vueNouvelles(sous === 'etat');
  if (sous === 'appel' || sous === 'appel-nouveau') return vueAppel(sous === 'appel-nouveau');
  if (sous === 'signal') return vueSignal();
  if (sous === 'partir') return vuePartir(arg);
  if (sous === 'detresse') return vueDetresse();
  if (sous === 'silence') return vueSilence();
  if (sous === 'envoyer') return vueEnvoyer();
  if (sous === 'recevoir') return vueRecevoir();
  const f = gps.fix, l = radio.contacts.filter((c) => c.type === 1).map((c) => ({ c, r: positionsRecues(radio.messages, c), n: dernierEtat(radio.messages, radio.filContact(c)) })).filter((x) => x.r || x.n)
    .sort((a, b) => GRAVITE(b.n) - GRAVITE(a.n) || Math.max(b.r?.temps ?? 0, b.n?.recu ?? 0) - Math.max(a.r?.temps ?? 0, a.n?.recu ?? 0));
  return html`${entete('Mes proches', true)}${attenteAlertes()}${attente()}${suiviAlertes()}${gensAlerte()}
    ${l.map(({ c, r, n }) => html`<section class="proche"><a href="#/messages/loin/${encodeURIComponent(radio.filContact(c))}"><i class="etat-${n?.e ?? 'inconnu'}">${picto(n ? `etat-${n.e}` : 'proches')}</i><span><b>${c.nom}${n ? ` : ${nomEtat(n.e)}` : ''}</b>${n ? html`<small>Dit ${ilYA(n.dit)}</small>${enRetard(n) ? html`<small class="alerte">Pas de nouvelles depuis ${duree(Date.now() - n.recu)}, attendues aux ${n.heures} h</small>` : n.arrete ? html`<small>Envoi arrêté par ${c.nom}</small>` : ''}` : ''}${r ? html`<small>Vu ${ilYA(r.temps)}${f ? `, ${ou(f, r.pos)}` : ''}</small>` : ''}</span></a>${r ? html`<button class="rond" data-a="voir" data-v="${r.pos.lat},${r.pos.lon}" aria-label="${c.nom} sur la carte">${ico('carte')}</button>` : ''}</section>`)}
    ${l.some((x) => x.n && enRetard(x.n)) ? html`<p class="note">Un silence veut souvent dire une radio éteinte ou hors de portée. Écris à la personne avant de conclure.</p>` : ''}
    ${listeIntentions()}
    <h2>Moi</h2><ul class="liste">${suite('#/intention', 'Annoncer où je vais', 'Un endroit, une mission et une heure, sur leur carte')}${suite('#/proches/etat', position.etat ? `${nomEtat(position.etat.e)}, dit ${ilYA(position.etat.dit)}` : 'Dire comment je vais', position.reglage && position.actif() ? position.phrase() : 'À des gens choisis, par la radio MeshCore')}${suite('#/proches/signal', 'Signal secret', 'Deux mots pour dire « on me force à écrire »')}</ul>
    <button class="large" data-a="envoyer-position">${ico('envoyer')}Envoyer ma position une fois</button>${caseEcoute()}
    <h2>Tout ce que j’ai noté</h2><ul class="liste">${suite('#/proches/envoyer', 'Envoyer', 'Inventaire, sacs, famille, plan et points')}${suite('#/proches/recevoir', 'Recevoir', 'Par code QR, message ou fichier')}</ul>
    ${partage.dernier() ? html`<p class="note">Reçu de ${partage.dernier()!.de} ${ilYA(partage.dernier()!.temps)}.</p><button class="discret" data-a="partage-annuler">Revenir à avant cette réception</button>` : ''}`;
}
const ETATS_POS = { recu: 'Reçu', envoye: 'Envoyé, sans accusé de réception', rate: 'Pas parti' };
const boutonsEtat = () => html`<div class="mon-etat">${ETATS_MOI.map((e) => html`<button class="carreau etat-${e.id}" data-a="mon-etat" data-v="${e.id}" aria-pressed="${position.etat?.e === e.id}">${picto(`etat-${e.id}`)}<b>${e.nom}</b></button>`)}</div>
  ${position.etat ? html`<p>Tu as dit « ${nomEtat(position.etat.e)} » <b>${ilYA(position.etat.dit)}</b>. Touche encore pour le redire : tes proches voient cette heure.</p>` : ''}${position.etat?.e === 'aide' || position.etat?.e === 'blesse' ? html`<p class="alerte">Ceci n’appelle pas les secours. Si le cell capte, appelle le 911.</p>` : ''}`;
function vueNouvelles(etat: boolean): Brut {
  const r = position.reglage, titre = etat ? 'Comment je vais' : 'Mes nouvelles';
  if (r && position.actif()) return html`${entete(titre, true)}${position.quoi() === 'position' ? '' : boutonsEtat()}
    <section class="appareil"><span><b>${{ position: 'Position', etat: 'État', deux: 'État et position' }[position.quoi()]} ${r.heures === 1 ? 'chaque heure' : `aux ${r.heures} heures`}</b><small>${position.enCours ? 'Envoi en cours…' : `Prochain envoi vers ${heure(position.prochain())}`}${r.fin ? `. S’arrête ${heure(r.fin)}` : ''}</small></span><button data-a="position-stop">Arrêter</button></section>
    <ul class="liste">${r.a.map((d) => { const z = position.resultats[d.cle]; return html`<li><span class="ligne"><span><b>${d.nom}</b><small class="${z?.etat === 'rate' ? 'alerte' : ''}">${z ? `${ETATS_POS[z.etat]}${z.raison ? ` : ${z.raison}` : ''}, ${heure(z.temps)}` : 'Pas encore envoyé'}</small></span></span></li>`; })}</ul>
    <button class="large" data-a="position-maintenant" ${position.enCours ? 'disabled' : ''}>Envoyer maintenant</button>
    <p class="note">${surWeb ? 'Dans cette version, l’envoi marche seulement quand l’app est ouverte à l’écran.' : 'Garde ta radio près de toi. Ne balaie pas Survie hors des apps récentes : l’envoi s’arrêterait, et un avis te le dirait.'}</p>`;
  if (!bluetooth) return html`${entete(titre, true)}<p>L’envoi automatique passe par une radio MeshCore en Bluetooth, et Safari ne donne pas accès au Bluetooth.</p><p class="note">Sur un iPhone, l’app gratuite MeshCore reçoit les positions envoyées par Survie. Tant qu’il y a du réseau, l’app Localiser d’Apple fait ce travail toute seule.</p><button class="principal large" data-a="envoyer-position">${ico('envoyer')}L’envoyer une fois maintenant</button>`;
  const gens = radio.contacts.filter((c) => c.type === 1);
  if (!gens.length) return html`${entete(titre, true)}<p>Il te faut une radio MeshCore jumelée, et au moins une personne dans ses contacts. Elle doit avoir sa propre radio.</p><a class="bouton principal" href="#/messages">Aller à Messages</a>`;
  return html`${entete(titre, true)}${boutonsEtat()}<form id="position-auto">
    <label>Envoyer<select name="quoi"><option value="deux">Mon état et ma position</option><option value="etat">Mon état seulement</option><option value="position" ${etat ? '' : 'selected'}>Ma position seulement</option></select></label>
    <fieldset><legend>À qui, ${MAX_GENS} personnes au plus</legend>${gens.map((c) => html`<label class="case"><input type="checkbox" name="a" value="${c.cle}"><span>${c.nom}</span></label>`)}</fieldset>
    <label>Tous les combien<select name="heures">${HEURES.map((h) => html`<option value="${h}" ${h === 3 ? 'selected' : ''}>${h === 1 ? 'Chaque heure' : h === 24 ? 'Une fois par jour' : `Aux ${h} heures`}</option>`)}</select></label>
    <label>Pendant<select name="jours"><option value="1">24 heures</option><option value="3" selected>3 jours</option><option value="7">7 jours</option><option value="0">Jusqu’à ce que je l’arrête</option></select></label>
    <button class="principal">Commencer</button></form>
    <p class="note">Chaque envoi est chiffré : seules les personnes choisies le lisent. Si la personne est hors de portée, sans répéteur entre vous, il ne se rendra pas, et tu verras « sans accusé de réception ».</p>`;
}
function vueEnvoyer(): Brut {
  if (defile) return html`${entete('Montre ce code', true)}<canvas id="qr-defile" class="qr" role="img" aria-label="Code QR à montrer à l’autre téléphone"></canvas>
    <p>Sur l’autre cell : <b>Survie, Mes proches, Recevoir, Lire le code QR</b>. Tiens-le à une largeur de main de cet écran.</p>
    <p class="note">${defile.l.length > 1 ? `Le code change sans arrêt, c’est normal : tout tient dans ${defile.l.length} images. ` : ''}Aucun réseau nécessaire.${defile.foyer ? ' Pour combiner vos deux inventaires, faites ensuite l’inverse.' : ''} Ne le montre qu’à la personne voulue.</p>
    <button class="large" data-a="partager-app">L’autre cell n’a pas encore Survie</button><button class="discret" data-a="qr-fin">Terminé</button>`;
  if (codeMontre) return html`${entete('Le code', true)}<p>Dis ce code au téléphone. Ne l’écris pas dans la même conversation que l’envoi : qui a les deux peut tout lire.</p><p class="code-partage">${codeMontre.code}</p>
    <p class="note">${codeMontre.foyer ? 'C’est le code de votre maison : il reste le même la prochaine fois, et l’autre téléphone le retient.' : 'Il sert pour cet envoi seulement.'}</p>
    <p class="note">L’autre personne copie le message au complet, puis touche Survie, Mes proches, Recevoir, Coller le message.</p>
    ${fichierPret.length <= MAX_MESSAGE ? html`<button class="large" data-a="partage-renvoyer">${ico('envoyer')}Envoyer le message encore</button>` : html`<p class="note">Ton setup est trop long pour un message : il part en fichier.</p>`}<button class="large" data-a="partage-fichier">Envoyer comme fichier</button>`;
  return html`${entete('Envoyer', true)}<form id="partage-envoi">
    <fieldset><legend>À qui</legend><label class="case"><input type="radio" name="foyer" value="1" checked><span><b>Quelqu’un de ma maison</b><small>Inventaire, sacs, famille, plan, points et réglages. Vos changements se combinent.</small></span></label>
    <label class="case"><input type="radio" name="foyer" value=""><span><b>Quelqu’un d’ailleurs</b><small>Seulement tes points sur la carte, sans tes réserves.</small></span></label></fieldset>
    <label>Ton prénom<input name="nom" required maxlength="30" value="${partage.nom()}"></label>
    ${famille.special.liste.length ? html`<label class="case" id="avec-sante"><input type="checkbox" name="sante"><span>Ajouter ce qu’il faut avoir pour la santé, sans dire pour qui</span></label>` : ''}
    ${argent.articles().length ? html`<label class="case" id="avec-argent"><input type="checkbox" name="argent"><span>Ajouter l’argent comptant : montants et endroits</span></label>` : ''}
    <button class="principal" value="qr">On est ensemble : code QR</button><button class="principal" value="loin">On est loin : Messenger, courriel…</button></form>
    <p class="note">À distance, l’envoi est chiffré et tu dis le code au téléphone. Le coffre, ta fiche médicale et tes images ne partent pas. Les cartes sont trop lourdes : l’autre téléphone reçoit la liste des zones à télécharger.</p>`;
}
function vueRecevoir(): Brut {
  if (recu) {
    const { p, f } = recu, rien = !f.nouveaux && !f.changes && !f.retires, n = (k: number, un: string, des: string) => (k ? html`<li><b>${k}</b> ${k > 1 ? des : un}</li>` : '');
    return html`${entete(`De ${p.de}`, true)}<p class="note">Préparé ${ilYA(p.temps)}.</p>
      ${rien ? html`<p>Tout est déjà pareil sur ce téléphone.</p>` : html`<ul class="compte">${n(f.nouveaux, 'chose ajoutée', 'choses ajoutées')}${n(f.changes, 'chose mise à jour', 'choses mises à jour')}${n(f.retires, 'chose retirée', 'choses retirées')}</ul>
      ${p.foyer && inventaire.articles.length && !partage.dernier() ? html`<p class="alerte">Ton inventaire n’est pas vide. Si vous avez noté les mêmes choses chacun de votre côté, elles seront en double : efface celles en trop ensuite.</p>` : ''}`}
      ${rien && !f.zones.length ? html`<button class="principal large" data-a="partage-refuser">Fermer</button>` : html`<button class="principal large" data-a="partage-accepter">Ajouter à ce téléphone</button><button class="discret" data-a="partage-refuser">Ne rien changer</button>`}
      <p class="note">Le changement le plus récent gagne, d’un côté comme de l’autre. Tu pourras revenir en arrière.</p>`;
  }
  if (arrive) return vueCode();
  if (viseur) return html`${entete('Vise le code', true)}<div id="viseur"></div><p id="qr-compte" class="compte-qr" role="status">Place tout le code dans le carré.</p><button class="discret" data-a="qr-fin">Arrêter</button>`;
  return html`${entete('Recevoir', true)}<button class="principal large" data-a="qr-lire">Lire le code QR</button><p class="note">Sur l’autre cell : Mes proches, Envoyer, Montrer un code QR.</p>
    <h2>On est loin</h2><p>Dans Messenger, garde le doigt sur le message reçu et touche <b>Copier</b>. Puis reviens ici.</p><button class="principal large" data-a="partage-coller">Coller le message</button>
    <details><summary>J’ai reçu un fichier</summary><form id="partage-fichier"><label>Fichier reçu<input name="f" type="file" required data-choix></label><button>Ouvrir le fichier</button></form></details>
    <p class="note">Rien ne change avant que tu acceptes.</p>`;
}
const vueCode = () => html`${entete('Partage reçu', true)}<p>Demande le code à la personne qui te l’envoie.</p><form id="partage-recu">
    <label>Code<input name="code" required maxlength="20" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="ABCD-EFGH-JKMN"></label><button class="principal">Ouvrir</button></form><button class="discret" data-a="partage-refuser">Ne pas l’ouvrir</button>`;
/** Zones de l'autre téléphone qu'on n'a pas encore. */
const zonesOffertes = () => partage.zonesVoulues().filter((z) => !listeZones.some((y) => y.id === z.id));

// ------------------------------------------------------------------ Famille
function resumeFamille(): string {
  const n = new Map<string, number>();
  for (const p of famille.personnes) { const g = groupe(ageDe(p)); n.set(g, (n.get(g) ?? 0) + 1); }
  return [...n].map(([g, k]) => `${k} ${g.toLowerCase()}${k > 1 ? 's' : ''}`).join(', ') + (famille.animaux ? ', animaux' : '');
}
const ageTexte = (p: Personne) => { const a = ageDe(p); return `${groupe(a)}, ${a < 1 ? 'moins de 1 an' : `${a} an${a > 1 ? 's' : ''}`}`; };
function vueFamille(id?: string): Brut {
  const p = id ? famille.personnes.find((x) => x.id === id) : null;
  if (p) return vueBesoins(p);
  return html`${entete('Ma famille', true)}
    ${famille.personnes.length ? html`<ul class="liste">${famille.personnes.map((x) => html`<li class="article"><a class="ligne" href="#/famille/${x.id}"><span><b>${x.nom}</b><small>${ageTexte(x)}</small></span>${ico('suite')}</a></li>`)}</ul>` : html`<p class="note">Ajoute chaque personne de la maison, toi compris. L’eau et la nourriture se calculent d’après les âges.</p>`}
    <button class="principal large" data-a="personne">Ajouter une personne</button>
    <label class="case"><input type="checkbox" data-a="animaux" ${famille.animaux ? 'checked' : ''}><span>On a des animaux</span></label>
    ${famille.animaux ? html`<p class="note">Leur nourriture s’ajoute à ta liste. Prévois aussi leur eau, elle n’est pas dans le calcul.</p>` : ''}
    <p class="note">Les noms et les âges restent sur ce téléphone. Les besoins de santé vont dans le coffre chiffré.</p>`;
}
const aHeure = (t: number) => { const d = new Date(t), j = d.toDateString() === new Date().toDateString() ? '' : d.getTime() > Date.now() ? 'demain à ' : `${d.toLocaleDateString('fr-CA', { weekday: 'long' })} à `; return `${j}${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`; };
const lesDoses = () => (coffre.besoins.doses ??= []);
const quandDose = (d: Dose) => { const x = prochaine(d); return x ? html`<small class="alerte entier">Pas avant ${aHeure(x.quand)}${x.raison === 'max' ? `, maximum de ${direMax(d)} en 24 heures atteint` : ''}</small>` : html`<small>${d.prises.length ? 'Permis maintenant' : 'Aucune prise notée'}</small>`; };
function carnet(p: Personne): Brut {
  const l = lesDoses().filter((d) => d.a === p.id);
  return html`<h2>Carnet de doses</h2>${l.length ? html`<ul class="liste">${l.map((d) => html`<li class="article"><button class="ligne" data-a="dose" data-v="${d.id}"><span><b>${d.nom}${d.dose ? `, ${d.dose}` : ''}</b>${quandDose(d)}${d.prises.length ? html`<small class="entier">Dernière : ${aHeure(d.prises.at(-1)!)}. ${dire24(d)}</small>` : ''}</span></button><button data-a="dose-prise" data-v="${d.id}">Donner</button></li>`)}</ul>` : html`<p class="note">Note chaque prise ici : la prochaine heure permise s’affiche, et personne ne double la dose.</p>`}
    <button data-a="dose" data-c="${p.id}">Ajouter un médicament</button>`;
}
/** Avant la 0.52, le maximum se comptait en prises : ces fiches gardent leur formulaire. */
const champsDoseAncienne = (d: Dose) => html`<label>Dose à chaque prise<input name="dose" maxlength="40" value="${d.dose}"></label>
    <div class="deux"><label>Heures entre deux prises<input name="heures" required inputmode="decimal" value="${nb(d.heures)}"></label><label>Prises au plus en 24 h<input name="max" required inputmode="numeric" value="${d.max || ''}"></label></div>`;
/** `de` : médicament de l'inventaire dont l'étiquette est reprise. `suite` : noter une prise juste après. */
function feuilleDose(a: string, d?: Dose, de?: Article, suite = false) {
  const l = d ? [] : avecPosologie(inventaire.articles);
  feuille(html`<h2>${d ? 'Modifier' : 'Ajouter un médicament'}</h2>${l.length && !suite ? html`<div class="choix" id="dose-inventaire"><span>Reprendre de l’inventaire</span>${l.map((x) => html`<button type="button" data-a="dose-reprendre" data-v="${x.id}" data-c="${a}" aria-pressed="${x.id === de?.id}">${x.nom}</button>`)}</div>` : ''}
    <p class="note">Recopie l’étiquette ou l’ordonnance. L’app ne vérifie pas la dose, et ne voit pas que deux produits contiennent la même chose, comme le Tylenol et un sirop contre le rhume.</p>
    <form id="dose" data-id="${d?.id ?? ''}" data-pour="${a}" data-suite="${suite ? '1' : ''}"><label>Nom<input name="nom" required maxlength="60" value="${d?.nom ?? de?.nom ?? ''}"></label>${d && !d.poso ? champsDoseAncienne(d) : champsPoso(d?.poso ?? de?.posologie, de ? uniteDe(de.type) : 'pilule')}<button class="principal">Enregistrer</button></form>
    ${d?.prises.length ? html`<h2>Prises notées</h2><p>${d.prises.map((t, i) => (d.poso ? `${aHeure(t)}, ${enUnites(d.q?.[i] ?? 0, d.poso.unite)}` : aHeure(t))).slice(-12).reverse().join('; ')}</p><button class="discret" data-a="dose-oublier" data-v="${d.id}">Effacer la dernière prise</button>` : ''}${d ? html`<button class="discret" data-a="dose-effacer" data-v="${d.id}">Retirer du carnet</button>` : ''}`);
}
const heureChamp = (t: Date) => `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`;
/** Trop tôt ou au maximum : la réponse est non. On peut quand même noter ce qui est déjà avalé, sinon le compte serait faux. */
function feuillePrise(d: Dose, refus?: { h: string; n: number }) {
  const x = prochaine(d), non = !!x || !!refus, plein = !!refus || x?.raison === 'max';
  feuille(html`<h2>${d.nom}</h2><p class="note">${famille.personnes.find((p) => p.id === d.a)?.nom ?? ''}</p>
    ${non ? html`<p class="alerte"><b>${plein ? 'Non. Le maximum en 24 heures serait dépassé.' : 'Non. C’est trop tôt.'}</b> ${x ? `Prochaine prise permise : ${aHeure(x.quand)}${x.raison === 'max' ? `, à cause du maximum de ${direMax(d)} en 24 heures` : ''}.` : `L’étiquette dit ${direMax(d)} au plus.`}</p>` : d.poso ? html`<p><b>${direPosologie(d.poso)}</b></p>` : d.dose ? html`<p><b>${d.dose}</b></p>` : ''}
    ${d.prises.length ? html`<p>Dernière : ${aHeure(d.prises.at(-1)!)}. ${dire24(d)}.</p>` : ''}
    <form id="dose-prise" data-id="${d.id}" data-force="${non ? '1' : ''}"><div class="deux">${d.poso ? html`<label>Combien (${d.poso.unite === 'ml' ? 'ml' : d.poso.unite + 's'})<input name="n" inputmode="decimal" autocomplete="off" required value="${nb(refus?.n ?? combien(d))}"></label>` : ''}<label>Heure de la prise<input type="time" name="h" required value="${refus?.h ?? heureChamp(new Date())}"></label></div><button class="${non ? '' : 'principal'}">${non ? 'C’est déjà pris, noter quand même' : 'Noter cette prise'}</button></form>`);
}
/** « J'en ai pris », à partir de l'inventaire : la personne choisie ne va que dans le coffre. */
let aPrendre: { a: string; de: string; quand: number } | null = null;
function suitePrise() {
  const v = aPrendre; aPrendre = null;
  const de = v && Date.now() - v.quand < 5 * 60_000 && route()[0] === 'famille' && route()[1] === v.a && inventaire.articles.find((x) => x.id === v.de); if (!v || !de || !coffre.ouvert) return;
  const d = lesDoses().find((x) => x.a === v.a && normaliser(x.nom) === normaliser(de.nom)); if (d) feuillePrise(d); else feuilleDose(v.a, undefined, de, true);
}
const garderDoses = async (l: Dose[]) => { coffre.besoins.doses = l; await coffre.garderBesoins(); };
function vueBesoins(p: Personne): Brut {
  const haut = html`${entete(p.nom, true)}<div class="reglage"><span>${ageTexte(p)}</span><button data-a="personne" data-v="${p.id}">Modifier</button></div>`, tete = html`${haut}<h2>Besoins particuliers et carnet de doses</h2>`;
  if (!coffre.existe) return html`${tete}<p class="note">Les besoins de santé sont gardés dans le coffre chiffré. Crée-le d’abord, puis reviens ici.</p><a class="bouton principal" href="#/coffre">Créer le coffre</a>`;
  if (!coffre.ouvert) return html`${tete}<p class="note">Ouvre le coffre pour les voir ou les changer.</p><form id="coffre-ouvrir">${champPhrase('phrase', 'Phrase secrète')}<button class="principal">Ouvrir</button></form>`;
  const f = coffre.besoins.fiches[p.id] ?? { choix: [], medicaments: '', notes: '' };
  return html`${haut}${carnet(p)}<h2>Besoins particuliers</h2><form id="besoins" data-id="${p.id}"><div>${BESOINS.map((b) => html`<label class="case"><input type="checkbox" name="choix" value="${b.id}" ${f.choix.includes(b.id) ? 'checked' : ''}><span>${b.nom}</span></label>`)}</div>
    <label>Médicaments à toujours avoir, un par ligne<textarea name="medicaments" rows="3">${f.medicaments}</textarea></label>
    <label>Notes : doses, allergies, médecin, pharmacie<textarea name="notes" rows="4">${f.notes}</textarea></label><button class="principal">Enregistrer</button></form>
    <p class="note">L’inventaire affichera quoi avoir, comme « Insuline, 14 jours », sans dire pour qui, même quand le coffre est fermé. Cette liste est générale : fais-la vérifier par ton pharmacien.</p>`;
}
function feuillePersonne(p?: Personne) {
  feuille(html`<h2>${p ? 'Modifier' : 'Ajouter une personne'}</h2><form id="personne" data-id="${p?.id ?? ''}"><div class="deux"><label>Prénom<input name="nom" required maxlength="30" value="${p?.nom ?? ''}"></label><label>Âge<input name="age" required inputmode="numeric" maxlength="3" value="${p ? ageDe(p) : ''}" placeholder="0 si bébé"></label></div><button class="principal">Enregistrer</button></form>
    ${p ? html`<button class="discret" data-a="effacer-personne" data-v="${p.id}">Retirer de la famille</button>` : ''}`);
}

/** Tout, une partie ou rien : la question ne se pose pas dans un sac. */
const champEmporte = (a: Partial<Article>, dans: string) => {
  if (inventaire.contenant(a.id ? endroit(a as Article) : dans)?.genre === 'sac') return '';
  const choix = a.emporte === undefined ? 'tout' : a.emporte ? 'part' : 'rien';
  return html`<div id="combien" ${a.depart?.length ? '' : 'hidden'}><label>Combien j’en apporte<select name="emporte" ${a.id ? 'data-touche="1"' : ''}>${[['tout', 'Tout'], ['part', 'Une partie'], ['rien', 'Rien']].map(([v, t]) => html`<option value="${v}" ${v === choix ? 'selected' : ''}>${t}</option>`)}</select></label>
    <label id="part" ${choix === 'part' ? '' : 'hidden'}>Combien, sur la quantité notée plus haut<input name="part" inputmode="decimal" autocomplete="off" value="${a.emporte ? nb(a.emporte) : ''}"></label></div>`;
};
/** Où c'est rangé : choisi à l'ajout, puis changé par « Déplacer », qui peut n'en déplacer qu'une partie. */
const champOu = (a: Partial<Article>, dans: string) => (a.id ? html`<div class="reglage"><span>Rangé : ${inventaire.chemin(endroit(a as Article))}</span>${inventaire.contenants.length > 1 ? html`<button type="button" data-a="deplacer" data-v="${a.id}">Déplacer</button>` : ''}</div>` : html`<label>Où<select name="dans">${choixContenant(dans)}</select></label>`);
/** Relié aux trois cases (depart.ts). Dans un sac, la chose suit le sac. */
const champDepart = (a: Partial<Article>, dans: string) => (estSac(a.id ? endroit(a as Article) : dans) ? '' : html`<fieldset id="pars"><legend>En bugout, je l’apporte</legend><input type="hidden" name="cases" value="1">${([['pied', 'À pied'], ['auto', 'En voiture'], ['reste', 'Reste à la maison']] as const).map(([c, t]) => html`<label class="puce"><input type="checkbox" name="case" value="${c}" ${c === 'reste' ? (a.depart?.length ? '' : 'checked') : a.depart?.includes(c) ? 'checked' : ''}><span>${t}</span></label>`)}</fieldset>`);
const casesCochees = (f: HTMLFormElement) => MOYENS.filter((m) => f.querySelector<HTMLInputElement>(`[name=case][value=${m}]`)?.checked);
const lireDepart = (d: Record<string, string>, f: HTMLFormElement) => (d.cases ? { depart: casesCochees(f) } : {});
/** Une chose qui part se transporte, même lourde : on demande combien. */
function choisirCase(e: HTMLInputElement) {
  const f = e.form!, avant = MOYENS.filter((m) => (m === e.value ? !e.checked : casesCochees(f).includes(m))), l = toucher(e.value as Case, avant), c = l.length ? 'part' : 'reste';
  for (const x of f.querySelectorAll<HTMLInputElement>('[name=case]')) x.checked = x.value === 'reste' ? !l.length : l.includes(x.value as 'pied');
  const s = $<HTMLSelectElement>('#feuille [name=emporte]'); if (!s) return;
  $('#combien').hidden = c === 'reste'; if (c !== 'reste') { if (s.value === 'rien') s.value = 'tout'; s.dataset.touche = '1'; } $('#part').hidden = s.value !== 'part';
}
/** Un contenant trop lourd à porter est proposé comme fixe, tant que la personne n'a pas choisi. */
function proposerFixe(kg: number) {
  const s = $<HTMLSelectElement>('#feuille [name=emporte]'); if (!s) return;
  if (!s.dataset.touche) s.value = kg >= TROP_LOURD_KG ? 'rien' : 'tout';
  $('#part').hidden = s.value !== 'part';
}
const lireEmporte = (d: Record<string, string>, qte: number): number | undefined | null => {
  if (!d.emporte || d.emporte === 'tout') return undefined;
  if (d.emporte === 'rien') return 0;
  const n = lireQuantite(d.part ?? '');
  return n === null || n === 0 ? null : n >= qte ? undefined : n;
};

/** Nourriture : l'étiquette donne les calories par portion, l'app calcule l'emballage et le total. */
function feuilleAliment(a: Partial<Article> = {}, dans = MAISON) {
  const e = a.etiquette, regimes = inventaire.essentiels().filter((x) => x.id.startsWith('repas-')), val = (n?: number) => (n === undefined ? '' : nb(n));
  feuille(html`<h2>${a.id ? 'Modifier' : 'Ajouter à manger'}</h2><form id="aliment" data-id="${a.id ?? ''}" data-dans="${dans}">
    <label>Aliment<input name="nom" required maxlength="60" autocomplete="off" value="${a.nom ?? ''}" placeholder="Riz, thon, beurre d’arachide"></label><div id="propositions"></div>
    <button type="button" class="large" data-a="photo-etiquette">Photographier l’étiquette</button><div id="lecture" aria-live="polite"></div>
    <fieldset><legend>Calories, selon l’étiquette</legend><div class="trois"><label>Calories<input name="kcal" inputmode="decimal" autocomplete="off" required value="${val(e?.kcal ?? a.kcal)}" placeholder="220"></label><label>pour (g ou ml)<input name="pour" inputmode="decimal" autocomplete="off" value="${val(e?.pour)}" placeholder="55"></label></div></fieldset>
    <div class="trois"><label>Contenu d’un emballage (g ou ml)<input name="poids" inputmode="decimal" autocomplete="off" value="${val(e?.poids)}" placeholder="900"></label><label>Nombre d’emballages<input name="qte" inputmode="decimal" autocomplete="off" required value="${a.qte === undefined ? '1' : nb(a.qte)}"></label></div>
    <p id="total" class="total" aria-live="polite"></p>
    ${champsExpire(a, true)}
    <label class="case"><input type="checkbox" name="cuire" ${a.cuire ? 'checked' : ''}><span>Il faut de l’eau et une cuisson</span></label>
    <label class="case"><input type="checkbox" name="gel" ${a.gel ? 'checked' : ''}><span>Au congélateur : perdu après ${JOURS_CONGELE} jours de panne</span></label>
    ${champOu(a, dans)}${champDepart(a, dans)}${champEmporte(a, dans)}
    ${regimes.length ? html`<label>Convient à<select name="type"><option value="nourriture">Tout le monde, sans régime spécial</option>${regimes.map((r) => html`<option value="${r.id}" ${r.id === a.type ? 'selected' : ''}>${r.nom}</option>`)}</select></label>` : ''}
    ${enregistrer(!a.id)}</form>
    ${boutonRenouveler(a)}${a.id ? html`<button class="discret" data-a="effacer-article" data-v="${a.id}">Effacer</button>` : ''}`);
  totalAliment();
}
const champ = (n: string) => $<HTMLInputElement>(`#aliment [name=${n}]`);
const lireChamp = (n: string) => lireQuantite(champ(n).value) || undefined;
const lireEtiquette = () => { const kcal = lireChamp('kcal'); return kcal ? { kcal, pour: lireChamp('pour'), poids: lireChamp('poids') } : null; };
function totalAliment() {
  const e = lireEtiquette(), q = lireChamp('qte') ?? 0, g = lireChamp('poids') ?? 0;
  proposerFixe(g / 1000);
  if (!e) { $('#total').textContent = ''; return; }
  const un = kcalEmballage(e), jours = (un * q) / kcalParJour(inventaire.foyer());
  $('#total').innerHTML = html`<b>${nb(un * q)} kcal en tout</b>${e.pour && e.poids ? `${nb(un)} par emballage. ` : e.pour || e.poids ? 'Il manque la portion ou le contenu : je compte ces calories pour tout l’emballage. ' : 'Compté pour tout l’emballage. '}${g * q >= 1000 ? `${nb(Math.round((g * q) / 100) / 10)} kg. ` : ''}${Number.isFinite(jours) ? (jours < 0.1 ? 'Moins d’un dixième de jour' : `${nb(Math.round(jours * 10) / 10)} ${jours >= 1.95 ? 'jours' : 'jour'}`) + ` pour ${inventaire.foyer().personnes > 1 ? 'ta famille' : 'toi'}.` : ''}`.s;
}
let urlEtiquette = '';
/** La photo reste affichée au-dessus des champs : c'est la personne qui confirme les chiffres. */
function photoEtiquette() {
  const i = document.createElement('input');
  i.type = 'file'; i.accept = 'image/*'; i.setAttribute('capture', 'environment');
  i.addEventListener('change', async () => {
    const f = i.files?.[0], z = $('#lecture'), b = $<HTMLButtonElement>('#aliment [data-a="photo-etiquette"]'); if (!f || !z) return;
    if (urlEtiquette) URL.revokeObjectURL(urlEtiquette);
    urlEtiquette = URL.createObjectURL(f); b.disabled = true;
    const dire = (c: Brut) => { z.innerHTML = html`${c}<img src="${urlEtiquette}" alt="Ta photo de l’étiquette">`.s; };
    dire(html`<p>Lecture de l’étiquette. Ça peut prendre une vingtaine de secondes.</p>`);
    try {
      const { lireEtiquettePhoto } = await import('./lib/etiquette'), r = await lireEtiquettePhoto(f);
      if (!z.isConnected) return;
      if (r.kcal !== undefined) champ('kcal').value = String(r.kcal);
      if (r.pour !== undefined) champ('pour').value = nb(r.pour);
      const vus = [r.kcal === undefined ? '' : `${r.kcal} calories`, r.pour === undefined ? '' : `pour ${nb(r.pour)} ${r.unite}`].filter(Boolean).join(' ');
      const manque = r.kcal === undefined ? 'Je n’ai pas pu lire les calories.' : r.pour === undefined ? 'Je n’ai pas pu lire la portion.' : '';
      dire(html`<p><b>${vus ? `Lu : ${vus}.` : 'Je n’ai rien pu lire.'}</b> ${manque ? `${vus ? manque + ' ' : ''}Écris-les en regardant la photo, ou reprends-la de plus près, bien droite et sans reflet.` : r.sur ? 'Le compte concorde avec les gras, les glucides et les protéines. Compare quand même avec la photo.' : 'Compare avec la photo avant d’enregistrer.'}</p><p>Écris ensuite le contenu de l’emballage : il est rarement dans ce tableau.</p>`);
      totalAliment();
    } catch (e) { if (z.isConnected) dire(html`<p class="alerte">La lecture n’a pas marché. Écris les chiffres en regardant la photo. ${(e as Error).message ?? ''}</p>`); }
    finally { b.disabled = false; void coffre.nettoyer(); }
  });
  i.addEventListener('cancel', () => void coffre.nettoyer());
  i.click();
}
function proposer() {
  const q = normaliser(champ('nom').value).split(' ').filter((m) => m.length > 1);
  const l = q.length ? ALIMENTS.filter((a) => { const t = ' ' + normaliser(a.nom + ' ' + a.mots); return q.every((m) => t.includes(' ' + m)); }).slice(0, 5) : [];
  $('#propositions').innerHTML = l.length ? html`<ul class="liste">${l.map((a) => html`<li><button type="button" class="ligne" data-a="choisir-aliment" data-v="${a.id}"><span>${a.nom}<small>${a.kcal} kcal pour 100 g</small></span></button></li>`)}</ul>`.s : '';
}
function choisirAliment(id: number) {
  const a = ALIMENTS.find((x) => x.id === id); if (!a) return;
  champ('nom').value = a.nom; champ('kcal').value = String(a.kcal); champ('pour').value = '100'; champ('cuire').checked = !!a.cuire;
  champ('poids').placeholder = String(a.g); $('#propositions').innerHTML = html`<p class="note">Moyenne de Santé Canada. Écris le ${a.egoutte ? 'poids égoutté' : 'contenu'} de ton emballage${a.g > 100 ? `, souvent autour de ${nb(a.g)} g` : ''}.</p>`.s;
  champ('poids').focus(); totalAliment();
}

const estSac = (id: string) => inventaire.contenant(id)?.genre === 'sac';
/** Réserves d'eau courantes. Chauffe-eau : volumes en gallons impériaux, comme sur les modèles vendus au Québec. */
const EAUX: { nom: string; n?: number; unite: UniteVolume; eau: UsageEau; emporte: 'tout' | 'rien' }[] = [
  { nom: 'Chauffe-eau 40 gallons', n: 40, unite: 'gal', eau: 'boire', emporte: 'rien' }, { nom: 'Chauffe-eau 60 gallons', n: 60, unite: 'gal', eau: 'boire', emporte: 'rien' },
  { nom: 'Cruche de 18,9 L', n: 18.9, unite: 'L', eau: 'boire', emporte: 'tout' }, { nom: 'Caisse de 24 bouteilles', n: 12, unite: 'L', eau: 'boire', emporte: 'tout' },
  { nom: 'Baril de pluie', unite: 'L', eau: 'traiter', emporte: 'rien' }, { nom: 'Piscine ou spa', unite: 'L', eau: 'laver', emporte: 'rien' },
];
/** L'eau et l'essence se notent en contenants de tant de litres ou de gallons; le reste, en quantité. */
function champsMesure(a: Partial<Article>, type: string): Brut {
  const q = (t: string, defaut = '') => html`<label>${t}<input name="qte" inputmode="decimal" autocomplete="off" required value="${a.qte === undefined ? defaut : nb(a.qte)}"></label>`, n = (nom: string, t: string, v?: number) => html`<label>${t}<input name="${nom}" inputmode="decimal" autocomplete="off" required value="${v === undefined ? '' : nb(v)}"></label>`;
  const puces = (action: string, l: (readonly [string, string])[], actif = '') => html`<div class="choix">${l.map(([v, t]) => html`<button type="button" data-a="${action}" data-v="${v}" aria-pressed="${v === actif}">${t}</button>`)}</div>`, total = html`<p id="litres" class="total" aria-live="polite"></p>`;
  if (type === 'traitement') {
    const g = a.traitement?.genre ?? 'pastilles', t = a.traitement;
    return html`${puces('genre-traitement', [['pastilles', 'Pastilles'], ['filtre', 'Filtre'], ['javel', 'Eau de Javel']], g)}<input type="hidden" name="genre" value="${g}">
      ${g === 'pastilles' ? html`<div class="trois">${q('Combien de boîtes', '1')}${n('contenu', 'Pastilles par boîte', t?.contenu ?? 50)}</div>${n('litres', 'Litres traités par pastille, selon la boîte', t?.litres ?? 1)}`
        : g === 'filtre' ? html`<div class="trois">${q('Combien de filtres', '1')}${n('contenu', 'Litres qu’il peut encore filtrer', t?.contenu ?? 1000)}</div><p class="note">Le chiffre est sur l’emballage. Enlève ce que tu as déjà filtré. Un filtre qui a gelé mouillé n’est plus sûr.</p>`
          : html`<div class="trois">${q('Combien de bouteilles', '1')}${n('contenu', 'Litres par bouteille', t?.contenu ?? 1)}</div><p class="note">Non parfumée, environ 5 %. Compté à 4 gouttes par litre, la dose pour l’eau trouble ou froide. Elle faiblit avec le temps : note une date, un an au plus.</p>`}${total}`;
  }
  if (type === 'propane') return html`<div class="trois">${q('Combien de bonbonnes', '1')}${n('gaz', 'Gaz dans chacune (g)', a.gaz ?? (a.qte === undefined ? GAZ_PETITE : undefined))}</div>${puces('grosseur-gaz', [['230', 'Cartouche 230 g'], ['465', 'Verte 465 g'], ['9000', 'BBQ 9 kg']])}${total}`;
  if (type === 'rechaud') { const b = a.brule ?? carburantsDe(a.nom ?? '') ?? []; return html`${q('Combien', '1')}<fieldset id="brule"><legend>Il brûle</legend>${CARBURANTS.map(([c, t]) => html`<label class="puce"><input type="checkbox" name="brule-${c}" value="1" ${b.includes(c) ? 'checked' : ''} ${a.brule ? 'data-touche="1"' : ''}><span>${t}</span></label>`)}</fieldset><div id="litres" class="total" aria-live="polite"></div>`; }
  if (type === 'generatrice') return html`<div class="trois">${q('Quantité', '1')}${n('conso', 'Essence à l’heure (L)', a.conso)}</div>${puces('conso', [['0,5', 'À onduleur, 2 000 W'], ['2', 'Ordinaire, 5 000 W']])}<p class="note">À charge légère. Le manuel donne la durée d’un réservoir : divise ses litres par ces heures.</p>${total}`;
  if (type === 'batterie') return html`<div class="trois">${q('Combien', '1')}<label>Capacité en Wh<input name="wh" inputmode="decimal" autocomplete="off" value="${a.taille ? nb(enWh(a.taille)) : ''}"></label><label>ou en mAh<input name="taille" inputmode="decimal" autocomplete="off" value="${a.taille ? nb(a.taille) : ''}"></label></div><p class="note">L’un remplit l’autre, à 3,7 V. Si l’étiquette donne les deux, écris les Wh.</p><div id="litres" class="total" aria-live="polite"></div>`;
  const m = mesureDe(type);
  if (m.montant) return html`<label>Montant ($)<input name="montant" inputmode="decimal" autocomplete="off" required value="${a.montant !== undefined ? nb(a.montant) : (a.qte ?? 1) > 1 ? nb(a.qte!) : ''}" placeholder="200"></label><input type="hidden" name="qte" value="1"><p class="note">Noté sans chiffrement sur ce cell, et caché à l’écran tant que tu ne demandes pas à le voir. Garde surtout des petites coupures.</p>`;
  if (m.parJour) { const pj = a.parJour ?? (a.qte === undefined ? m.parJour.defaut : 1); return html`<div class="deux"><label>${m.parJour.nom}<input name="doses" inputmode="decimal" autocomplete="off" required value="${a.qte === undefined ? '' : nb(Math.round(a.qte * (pj ?? 1) * 10) / 10)}"></label><label>${m.parJour.par}<input name="parJour" inputmode="decimal" autocomplete="off" required value="${pj ? nb(pj) : ''}"></label></div>${total}`; }
  if (m.combien) return html`${m.sortes ? html`<div class="choix" id="sortes">${m.sortes.map((s) => html`<button type="button" data-a="sorte" data-v="${s}" aria-pressed="${s === a.sorte}">${s}</button>`)}</div><input type="hidden" name="sorte" value="${a.sorte ?? ''}">${a.id && !a.sorte ? html`<p class="note">C’était noté en jeux. Choisis le format et recompte en piles.</p>` : ''}` : ''}
    ${m.taille ? html`<div class="deux">${q(m.combien, '1')}<label>${m.taille.nom}<input name="taille" inputmode="decimal" autocomplete="off" value="${a.taille ? nb(a.taille) : ''}"></label></div>` : q(m.combien, m.sortes ? '' : '1')}`;
  if (!enVolume(type)) return html`<label>Quantité<input name="qte" inputmode="decimal" autocomplete="off" required value="${a.qte === undefined ? '' : nb(a.qte)}"></label>`;
  const v = a.volume ?? (a.qte === undefined ? undefined : { n: a.format ?? a.qte, unite: 'L' as const }), nombre = a.format ? a.qte! : 1;
  return html`<div class="trois"><label>Combien de contenants<input name="qte" inputmode="decimal" autocomplete="off" required value="${nb(nombre)}"></label><label>Volume de chacun<input name="volume" inputmode="decimal" autocomplete="off" required value="${v ? nb(v.n) : ''}"></label></div>
    <label>En<select name="unite">${([['L', 'litres'], ['gal', 'gallons du Canada (4,5 L)'], ['galUS', 'gallons américains (3,8 L)']] as const).map(([u, t]) => html`<option value="${u}" ${u === v?.unite ? 'selected' : ''}>${t}</option>`)}</select></label><p id="litres" class="total" aria-live="polite"></p>
    ${type === 'eau' ? html`<label>Cette eau est<select name="eau">${USAGES.map(([u, t]) => html`<option value="${u}" ${u === (a.eau ?? 'boire') ? 'selected' : ''}>${t}</option>`)}</select></label>` : ''}`;
}
const lireVolume = (d: Record<string, string>) => { const n = lireQuantite(d.volume ?? ''); return n ? { n, unite: d.unite as UniteVolume } : null; };
/** La quantité dans l'unité du besoin : ce qui se prend chaque jour devient des jours. */
const lireNombre = (d: Record<string, string>): number | null => {
  if (!mesureDe(d.type).parJour) return lireQuantite(d.qte ?? '');
  const n = lireQuantite(d.doses ?? ''), p = lireQuantite(d.parJour ?? ''); return n === null || !p ? null : n / p;
};
/** Traitement, gaz, génératrice : ce qui relie l'article au reste de l'inventaire. */
const lireParticulier = (d: Record<string, string>): Partial<Article> | null => {
  const n = (c: string) => lireQuantite(d[c] ?? '') || 0;
  if (d.type === 'traitement') { const genre = d.genre as GenreTraitement, contenu = n('contenu'), litres = genre === 'pastilles' ? n('litres') : undefined; return contenu && litres !== 0 ? { traitement: { genre, contenu, litres }, traite: traiteParUnite(genre, contenu, litres) } : null; }
  if (d.type === 'propane') return n('gaz') ? { gaz: n('gaz') } : null;
  if (d.type === 'rechaud') { const l = CARBURANTS.map(([c]) => c).filter((c) => d['brule-' + c]); return { brule: l.length ? l : undefined }; }
  if (d.type === 'generatrice') return n('conso') ? { conso: n('conso') } : null;
  const m = mesureDe(d.type);
  if (m.montant) return n('montant') ? { montant: n('montant') } : null;
  if (m.parJour) return n('parJour') ? { parJour: n('parJour') } : null;
  return { ...(m.sortes ? { sorte: d.sorte || undefined } : {}), ...(m.taille ? { taille: n('taille') || undefined } : {}) };
};
/** Ce que le réchaud change, avec ce qui est déjà noté. */
function totalRechaud(b: Carburant[], s: Systeme, nom: string): Brut {
  const ordinaire = /whisper ?lite/i.test(nom) && !/inter|univers/i.test(nom), l = litresDe(s.feu), jours = s.feu.joursCuisson;
  return html`${l ? html`<b>${l} pour cuire</b>${s.nourriture.crues > 0 ? `Il manquera du feu pour ${s.nourriture.joursCrus ? enJours(s.nourriture.joursCrus) : 'une partie'} de nourriture sèche. ` : jours ? 'Assez pour cuire toute ta nourriture sèche. ' : ''}1 L fait bouillir environ ${Math.round(GAZ_PAR_LITRE / GAZ_LITRE / (inventaire.froid() ? 2 : 1))} L d’eau.`
    : b.some((c) => c !== 'gaz') ? html`<b>Aucun ${b.includes('naphta') ? 'naphta' : 'litre d’essence'}${b.includes('naphta') && b.includes('essence') ? ' ni essence' : ''} noté</b>` : ''}
    ${ordinaire ? html`<p class="note">MSR : le WhisperLite ordinaire brûle seulement du naphta. L’International et l’Universal prennent aussi l’essence d’auto sans plomb. Le modèle est écrit sur la boîte ou le sac.</p>` : ''}${b.length ? html`<p class="alerte">Dehors seulement : il produit du monoxyde, qui ne sent rien.</p>` : ''}`;
}
function totalLitres() {
  const f = $<HTMLFormElement>('#article'); if (!f) return;
  const d = Object.fromEntries(new FormData(f)) as Record<string, string>, v = lireVolume(d), q = lireNombre(d) ?? 0;
  if (!enVolume(d.type)) {
    const x = lireParticulier(d), z = $('#litres'); proposerFixe(x?.gaz ? x.gaz / 1000 : 0);
    if (!z) return;
    if (!x || !q) { z.innerHTML = ''; return; }
    if (x.parJour) { z.innerHTML = html`<b>${q < 1 ? 'Moins d’un jour' : enJours(Math.floor(q))}</b>`.s; return; }
    if (d.type === 'batterie') { const l = reperesPile(x.taille ?? 0, q); z.innerHTML = l.length ? html`<p>À peu près, pleine et en bon état :</p><ul class="couvre">${l.map((r) => html`<li>${picto(r.p)}<b>${r.v}</b><small>${r.n}</small></li>`)}</ul>${l.length > 2 ? html`<p class="note">Un seul appareil à la fois. La prise 120 V use la pile même à vide : éteins-la.</p>` : ''}`.s : ''; return; }
    const s = inventaire.systeme({ id: f.dataset.id || '+', type: d.type, nom: '', qte: q, ...x });
    if (d.type === 'rechaud') { z.innerHTML = totalRechaud(x.brule ?? [], s, d.nom ?? '').s; return; }
    z.innerHTML = (x.traite ? html`<b>De quoi traiter ${nb(Math.round(x.traite * q))} L</b>${!s.eau.aTraiter ? 'Aucune eau à traiter n’est notée à la maison.' : s.eau.perdus >= 1 ? `Il restera ${nb(Math.round(s.eau.perdus))} L sans traitement, sur ${nb(Math.round(s.eau.aTraiter))}.` : `Assez pour tes ${nb(Math.round(s.eau.aTraiter))} L à traiter.`}`
      : x.gaz ? html`<b>${kilos(x.gaz * q)} de gaz</b>${s.nourriture.crues > 0 ? `Il manquera encore du feu pour ${s.nourriture.joursCrus ? enJours(s.nourriture.joursCrus) : 'une partie'} de nourriture sèche.` : s.feu.joursCuisson ? 'Assez pour cuire toute ta nourriture sèche.' : 'Aucune nourriture à cuire n’est notée.'}`
        : html`<b>${s.courant.litres ? `${nb(Math.round(s.courant.heures))} heures avec tes ${nb(Math.round(s.courant.litres))} L d’essence` : 'Aucune essence notée'}</b>${s.courant.litres ? `Soit ${enJours(Math.floor(s.courant.jours))} à ${HEURES_JOUR} heures par jour.` : ''}`).s;
    return;
  }
  proposerFixe(v ? enLitres(v) : 0);
  const l = v ? enLitres(v) * q : 0, j = l / eauParJour(inventaire.foyer());
  const sortie = $('#litres'); if (!sortie) return;
  sortie.innerHTML = !v ? '' : html`<b>${nb(Math.round(l * 10) / 10)} L en tout</b>${d.type !== 'eau' ? '' : d.eau === 'laver' ? 'Pas comptée dans l’eau à boire.' : `${j < 0.95 ? 'Moins d’un jour' : `${nb(Math.floor(j + 0.05))} ${j >= 1.95 ? 'jours' : 'jour'}`} pour ${inventaire.foyer().personnes > 1 ? 'ta famille' : 'toi'}${d.eau === 'traiter' ? ', une fois traitée' : ''}.`}`.s;
}
const remplir = (nom: string, v: string) => { $<HTMLInputElement>(`#article [name=${nom}]`).value = v; totalLitres(); };
function choisirEau(i: number) {
  const m = EAUX[i], c = (n: string) => $<HTMLInputElement>(`#article [name=${n}]`);
  if (c('type').value !== 'eau') { c('type').value = 'eau'; $('#mesure').innerHTML = champsMesure({}, 'eau').s; }
  c('nom').value = m.nom; c('volume').value = m.n ? nb(m.n) : ''; c('unite').value = m.unite; c('eau').value = m.eau; c('emporte').value = m.emporte; c('emporte').dataset.touche = '1';
  totalLitres(); c(m.n ? 'qte' : 'volume').focus(); if (m.n) c('qte').select();
}

/** Une date, ou une durée à partir d'aujourd'hui : l'une remplit l'autre. */
const champsExpire = (a: Partial<Article>, manger = estNourriture(a.type ?? '')) => html`<div class="deux expire"><label>Expire le<input name="expire" type="date" value="${a.expire ?? ''}"></label><label>ou bon pendant (jours)<input name="duree" inputmode="numeric" maxlength="5" autocomplete="off" value="${a.duree ? nb(a.duree) : ''}" placeholder="60"></label></div>${rappel.disponible ? html`<p class="note">Rappels ${manger ? '30 jours, ' : ''}7 jours, 3 jours et 1 jour avant.</p>` : ''}`;
const lireDuree = (t?: string) => { const n = Math.round(lireQuantite(t ?? '') ?? 0); return n >= 1 && n <= 36500 ? n : undefined; };
function lierExpire(e: HTMLInputElement): boolean {
  const c = (n: string) => e.form!.elements.namedItem(n) as HTMLInputElement;
  if (e.name === 'duree') { const n = lireDuree(e.value); c('expire').value = n ? dansJours(n) : ''; return true; }
  if (e.name === 'expire') { c('duree').value = ''; return true; }
  if (e.name === 'wh') { const n = lireQuantite(e.value); c('taille').value = n ? nb(enMah(n)) : ''; } // pas « true » : le calcul doit suivre
  if (e.name === 'taille' && c('wh')) { const n = lireQuantite(e.value); c('wh').value = n ? nb(enWh(n)) : ''; }
  return false;
}
/** Demande la permission des avis la première fois qu'une date est notée. */
async function permettreRappels(a: { expire?: string }) {
  if (a.expire && joursAvant(a.expire) > 0 && rappel.disponible && !(await rappel.permettre())) avis('Enregistré, mais les avis sont bloqués : aucun rappel. Permets-les dans les réglages Android de Survie.');
}
const boutonRenouveler = (a: Partial<Article>) => (a.id && a.expire ? html`<button class="large" data-a="renouveler" data-v="${a.id}">Renouvelé${a.duree ? `, bon ${enJours(a.duree)} de plus` : ''}</button>` : '');
function renouvele(id: string, jours?: number) {
  const a = inventaire.articles.find((x) => x.id === id); if (!a) return;
  const n = jours ?? a.duree;
  if (!n) { feuille(html`<h2>${a.nom} : renouvelé</h2><form id="renouveler" data-id="${a.id}">${champsExpire({ type: a.type })}<button class="principal">Enregistrer</button></form>`); return; }
  const { id: _, ...neuf } = renouveler(a, n); inventaire.enregistrer(neuf, id); fermer(); dessiner(true); avis(`${a.nom} : bon jusqu’au ${jourLong(neuf.expire!)}.`); void permettreRappels(neuf);
}
const jourLong = (d: string) => new Date(d + 'T12:00').toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', year: 'numeric' });

/** Choisir quoi ajouter, en images. `ajout.a` : l'article dont on change la sorte. */
let ajout: { dans: string; a?: Partial<Article> } = { dans: MAISON };
const bilanDe = (id: string) => { const c = inventaire.sacDe(id); return c ? inventaire.bilanSac(c, besoinsDuSac(c)) : inventaire.auLoin(id) ? undefined : inventaire.bilan(); };
function feuilleAjout(rayon = '') { feuille(vueAjout(rayon, ajout.dans, bilanDe(ajout.dans), !!ajout.a)); $('#feuille').scrollTop = 0; }
function choisirType(type: string, nom?: string) {
  const { a, dans } = ajout; if (!a) { feuilleArticle({ type, nom }, dans); return; }
  feuilleArticle({ id: a.id, nom: nom ?? (a.nom === inventaire.essentiel(a.type ?? '')?.nom ? undefined : a.nom), qte: a.qte, expire: a.expire, duree: a.duree, dans: a.dans, depart: a.depart, type }, dans);
}
const enregistrer = (neuf: boolean) => html`<button class="principal">Enregistrer</button>${neuf ? html`<button class="large" name="suite">Enregistrer, puis ajouter autre chose</button>` : ''}`;

/** Ce que dit l'étiquette, recopié : jamais une dose proposée. */
function champsPoso(p: Posologie | undefined, defaut: Unite): Brut {
  const c = (nom: string, t: string, v?: number) => html`<label>${t}<input name="poso-${nom}" inputmode="decimal" autocomplete="off" maxlength="6" value="${v === undefined ? '' : nb(v)}"></label>`, u = p?.unite ?? defaut;
  return html`<label>En quoi<select name="poso-unite">${UNITES.map((x) => html`<option value="${x}" ${x === u ? 'selected' : ''}>${x === 'ml' ? 'ml' : x[0].toUpperCase() + x.slice(1) + 's'}</option>`)}</select></label>
    <div class="trois">${c('debut', 'Première prise', p?.debut)}${c('suite', 'Prises suivantes', p?.suite)}${c('heures', 'Heures au moins entre deux prises', p?.heures)}${c('max', 'Maximum en 24 h', p?.max)}</div>
    <label>Autre consigne<input name="poso-note" maxlength="160" autocomplete="off" value="${p?.note ?? ''}" placeholder="Après chaque selle molle"></label>`;
}
const champsPosologie = ({ posologie: p }: Partial<Article>, type: string) => html`<details id="posologie"><summary>${p ? 'Corriger la posologie' : 'Posologie de l’étiquette'}</summary>${champsPoso(p, uniteDe(type))}<p class="note">Recopie l’étiquette. L’app ne propose et ne vérifie aucune dose. N’écris pas pour qui : l’inventaire n’est pas chiffré.</p></details>`;

function feuilleArticle(a: Partial<Article>, dans = MAISON) {
  if (a.type === undefined) { ajout = { dans }; feuilleAjout(); return; }
  const il = a.id ? undefined : bilanDe(dans)?.manquants.find((l) => l.e.id === a.type);
  if (estNourriture(a.type ?? '')) return feuilleAliment(a, dans);
  feuille(html`<h2>${a.id ? (a.posologie && a.nom) || 'Modifier' : 'Ajouter'}</h2>${a.id && aPosologie(a.type) ? html`${a.posologie ? html`<p id="posologie-dite"><b>${direPosologie(a.posologie)}</b></p>` : ''}<button class="large" data-a="jen-ai-pris" data-v="${a.id}">J’en ai pris</button>` : ''}${a.id ? blocNotices(a as Article) : ''}${a.id || estSac(dans) || a.type !== 'eau' ? '' : html`<div class="choix" id="modeles"><span>Vite fait</span>${EAUX.map((m, i) => html`<button type="button" data-a="modele-eau" data-v="${i}">${m.nom}</button>`)}</div>`}<form id="article" data-id="${a.id ?? ''}" data-dans="${dans}">
    ${choisi(a.type)}${il && il.besoin > 1 ? html`<p class="note">${besoinTexte(il)}.</p>` : ''}
    ${chose(a.type)?.note ? html`<p class="note">${chose(a.type)!.note}</p>` : ''}
    <label>${/^autre-|^$/.test(a.type) ? 'Nom' : A_NOTICE.has(a.type) ? 'Marque et modèle' : 'Nom, si tu veux préciser'}<input name="nom" maxlength="60" ${/^autre-|^$/.test(a.type) ? 'required' : ''} value="${a.nom ?? ''}" placeholder="${enVolume(a.type) ? 'Bidon bleu' : a.type === 'argent' ? 'Enveloppe' : A_NOTICE.has(a.type) ? 'Comme écrit sur l’appareil' : ''}"></label>${A_NOTICE.has(a.type) ? html`<div class="choix" id="modeles-appareil"></div>` : ''}
    <div id="mesure">${champsMesure(a, a.type)}</div>
    ${aPosologie(a.type) ? champsPosologie(a, a.type) : ''}
    ${mesureDe(a.type).sansDate && !a.expire ? '' : champsExpire(a)}
    ${champOu(a, dans)}${champDepart(a, dans)}${mesureDe(a.type).leger && a.emporte === undefined ? '' : champEmporte(a, dans)}
    ${enregistrer(!a.id)}</form>
    ${a.id && a.type === 'soins' ? html`<button class="large" data-a="ouvrir-trousse" data-v="${a.id}">Noter ce qu’elle contient</button>` : ''}${boutonRenouveler(a)}${a.id ? html`<button class="discret" data-a="effacer-article" data-v="${a.id}">Effacer</button>` : a.type ? html`<button class="discret" data-a="ecarter" data-v="${a.type}" data-c="${dans}">${inventaire.contenant(dans)?.genre === 'sac' ? 'Pas besoin de ça dans ce sac' : 'Je n’ai pas besoin de ça'}</button>` : ''}`);
  totalLitres();
}

// ------------------------------------------------------------------ Guides d'utilisation
const feuilleNotice = (a: Article) => { const v = pref<string[]>('noticesVoulues', []); feuille(vueTrouver(a, navigator.onLine, (_, n) => v.includes(n.url))); };
/** Télécharge le guide officiel et vérifie que le modèle y est écrit. */
async function prendreNotice(a: Appareil, n: Notice) {
  const d = await notices.telecharger(n), sur = await (await import('./ui/pdf')).contient(d, n.preuve);
  setPref('noticesVoulues', pref<string[]>('noticesVoulues', []).filter((u) => u !== n.url));
  return notices.garder(d, { nom: n.nom ?? '', url: n.url, langue: n.langue, fr: n.fr, note: n.note, appareil: a.id, doute: sur === true ? undefined : true });
}
/** Un PDF trouvé ou choisi par la personne : gardé avec un doute si le modèle n'y est pas écrit. */
async function garderNotice(a: Article, d: Uint8Array, url?: string) {
  const p = preuveDe(a.nom), sur = p ? await (await import('./ui/pdf')).contient(d, p) : null;
  const g = await notices.garder(d, { nom: a.nom, url, article: a.id, doute: sur === true ? undefined : true }); fermer(); aller(`#/notice/${g.id}`); avis('Guide gardé. Il se lit sans réseau.');
}
/** Demandés sans réseau : ils arrivent au retour du réseau. */
let noticesEnRoute = false;
async function noticesVoulues() {
  if (noticesEnRoute || !navigator.onLine || !notices.disponible) return; noticesEnRoute = true;
  try { for (const u of pref<string[]>('noticesVoulues', [])) { const a = APPAREILS.find((x) => x.notices.some((n) => n.url === u)); if (!a) continue; await prendreNotice(a, a.notices.find((n) => n.url === u)!); avis(`Guide gardé : ${nomComplet(a)}.`); } }
  catch { /* Le réseau est reparti : la demande reste pour la prochaine fois. */ } finally { noticesEnRoute = false; }
}
addEventListener('online', () => setTimeout(() => void noticesVoulues(), 3000)); setTimeout(() => void noticesVoulues(), 8000);
const allerPage = (n: number) => { const l = [...document.querySelectorAll<HTMLElement>('#notice .page')], e = l[Math.min(Math.max(1, n), l.length) - 1]; e?.scrollIntoView({ block: 'start' }); };
const pageVue = () => { const h = $('#notice-page').getBoundingClientRect().bottom; return +([...document.querySelectorAll<HTMLElement>('#notice .page')].find((e) => e.getBoundingClientRect().bottom > h + 40)?.dataset.page ?? 1); };
async function montrerNotice(id: string) {
  const c = $('#notice'); if (!c) return;
  try {
    const d = await notices.lire(id); if (!d) throw new Error('Le fichier a disparu. Efface ce guide et reprends-le.');
    const n = await (await import('./ui/pdf')).feuilleterPdf(d, c), i = document.querySelector<HTMLInputElement>('#notice-page [name=n]'); if (i) i.placeholder = `1 à ${n}`;
    if (c.dataset.fr) allerPage(+c.dataset.fr);
  } catch (e) { if (c.isConnected) c.innerHTML = html`<p class="alerte">Ce guide ne s’ouvre pas. ${(e as Error).message}</p>`.s; }
}

function blocMeteo(l: Lieu, titre: string): Brut {
  const m = meteo.de(l);
  if (!m) return html``;
  const vieux = Date.now() - m.recu > 12 * 36e5;
  return html`<section class="meteo"><h2>${titre}<small>${m.nom}</small></h2>
    <p class="${vieux ? 'alerte' : 'note'}">Reçu ${ilYA(m.recu)} (${heure(m.recu)}).${vieux ? ' Prévisions vieillies : fie-toi à la radio et au ciel.' : ''}</p>
    ${alertesActives(m).map((a) => html`<details class="appel"><summary>${a.titre[0].toUpperCase() + a.titre.slice(1)}, jusqu’à ${heure(a.expire)}</summary><p class="long">${a.texte}</p></details>`)}
    ${m.actuel ? html`<p>Au relevé : ${m.actuel}. Soleil de ${heure(m.lever)} à ${heure(m.coucher)}.</p>` : ''}
    <dl>${m.previsions.map((p) => html`<dt>${p.periode}</dt><dd>${p.texte}</dd>`)}</dl></section>`;
}
const listePostes = (l: Poste[]) => html`<ul class="postes">${l.map((p) => html`<li><b>${p.f}</b><span>${p.nom}<small>${p.note}</small></span></li>`)}</ul>`;
function vueRadio(): Brut {
  const d = dest();
  return html`${entete('Radio et météo', true)}
    ${blocMeteo('ici', 'Autour de toi')}${d ? blocMeteo('destination', d.nom) : ''}
    ${erreurMeteo ? html`<p class="alerte">${erreurMeteo}</p>` : ''}
    <button class="${meteo.de('ici') ? '' : 'principal'}" data-a="meteo" ${meteoEnCours ? 'disabled' : ''}>${meteoEnCours ? 'Mise à jour…' : meteo.de('ici') ? 'Mettre la météo à jour' : 'Garder les prévisions sur ce téléphone'}</button>
    <p class="note">D’Environnement Canada. Se met à jour seule quand tu ouvres l’app avec du réseau.</p>
    <h2>Quoi écouter</h2><p>Il te faut une radio à piles ou à manivelle : ton téléphone ne capte pas ces ondes. Essaie ces postes chez toi avant d’en avoir besoin.</p>
    ${REGIONS.map((r) => html`<details class="region" ${r === REGIONS[0] ? 'open' : ''}><summary>${r.nom}</summary>${listePostes(r.postes)}</details>`)}
    <h2>Pour parler</h2>${listePostes(EMETTEURS)}
    <p class="note">${DISPARUS}</p><p class="source">Fréquences relevées en décembre 2026. Un poste peut changer ou fermer.</p>`;
}
async function majMeteo(aLaMain: boolean) {
  if (meteoEnCours) return;
  const connu = meteo.de('ici'), d = dest();
  if (!navigator.onLine) { if (aLaMain) avis('Pas de réseau. Les dernières prévisions restent affichées.'); return; }
  if (!aLaMain && (!connu || Date.now() - connu.recu < 36e5)) return;
  if (aLaMain && !gps.fix) {
    await demarrerGps();
    for (let i = 0; i < 20 && !gps.fix; i++) await new Promise((r) => setTimeout(r, 500));
  }
  const z = listeZones[0]?.bbox, ou = gps.fix ?? connu?.lieu ?? (z ? { lon: (z[0] + z[2]) / 2, lat: (z[1] + z[3]) / 2 } : null);
  if (!ou) { erreurMeteo = 'Position inconnue. Active le GPS, puis réessaie.'; dessiner(true); return; }
  meteoEnCours = true; erreurMeteo = '';
  if (route()[0] === 'radio') dessiner(true);
  try {
    await meteo.mettreAJour('ici', ou);
    if (d) await meteo.mettreAJour('destination', d);
  } catch (e) { if (aLaMain) erreurMeteo = `Mise à jour impossible. ${/Environnement|Aucune/.test((e as Error).message) ? (e as Error).message : 'Vérifie ta connexion et réessaie.'}`; }
  meteoEnCours = false;
  if (route()[0] === 'radio' || surAccueil()) dessiner(true);
}

// ------------------------------------------------------------------ Urgence et fiche
const appels = () => html`<div class="appels"><a class="bouton rouge" href="tel:911">Appeler le 911</a><a class="bouton" href="tel:18447647669">Centre antipoison</a></div>
    ${gps.fix ? html`<p class="note">Ta position ${estRecent(gps.fix) ? 'actuelle' : `à ${heure(gps.fix.temps)}`} : <b>${fmtPos(gps.fix)}</b></p>` : ''}`;
/** Le bouton Urgence, présent partout : un toucher pour les bulles, un autre pour les gestes en images. */
const cetteSaison = () => saison(new Date(), meteo.de('ici'));
function feuilleUrgence() {
  const s = cetteSaison(), h = horsSaison(s);
  feuille(html`<h2>Qu’est-ce qui se passe?</h2>${appels()}${radio.appareil ? html`<a class="bouton large" href="#/proches/detresse">${picto('detresse')}Détresse par radio</a>` : ''}<div class="bulles-urgence">${bullesUrgence(s).map((b) => html`<a href="#/guide/${b.id}"><i>${picto(b.id as Picto)}</i>${b.nom}</a>`)}</div><a class="ligne seule hors-saison" href="#/guide/${h.id}"><span>${h.nom}<small>${h.pourquoi}</small></span>${ico('suite')}</a><div class="carreaux"><a class="carreau ton-soins" href="#/urgence">${picto('blesse')}<b>Autre blessure</b></a><a class="carreau ton-feu" href="#/sinistres">${picto('incendie')}<b>Feu, inondation</b></a><a class="carreau ton-eau" href="#/lieux">${picto('lieux')}<b>Hôpital proche</b></a></div>`);
}
function vueUrgence(): Brut {
  return html`${entete('Urgence', true)}${appels()}
    ${grille(guidesUrgents(cetteSaison()).map(choixGuide), 'soins')}
    <a class="ligne seule" href="#/fiche"><span>Ma fiche médicale</span>${ico('suite')}</a>`;
}
const CHAMPS: [string, string][] = [['nom', 'Nom et date de naissance'], ['sang', 'Groupe sanguin'], ['allergies', 'Allergies'], ['maladies', 'Maladies et opérations'], ['meds', 'Médicaments et doses'], ['contacts', 'Personnes à joindre']];
function vueFiche(): Brut {
  const v = pref<Record<string, string>>('fiche', {});
  return html`${entete('Ma fiche médicale', true)}<p class="note">Reste seulement sur ce téléphone. Pour les secours ou quelqu’un qui t’aide.</p>
    <form id="fiche">${CHAMPS.map(([k, t]) => html`<label>${t}<textarea name="${k}" rows="${k === 'contacts' || k === 'meds' ? 3 : 1}">${v[k] ?? ''}</textarea></label>`)}<button class="principal">Enregistrer</button></form>`;
}

// ------------------------------------------------------------------ Coffre
const champPhrase = (nom: string, t: string, neuve = false) => html`<label>${t}<input name="${nom}" type="password" required autocapitalize="none" spellcheck="false" autocomplete="${neuve ? 'new-password' : 'current-password'}"></label>`;
const restauration = () => html`<details><summary>Restaurer une sauvegarde</summary><form id="coffre-restaurer"><label>Fichier .coffre<input name="f" type="file" required data-choix></label>${champPhrase('phrase', 'Phrase secrète de cette sauvegarde')}<button>Restaurer</button></form></details>`;
const poids = (n: number) => (n < 1048576 ? `${Math.max(1, Math.round(n / 1024))} Ko` : `${(n / 1048576).toFixed(1).replace('.', ',')} Mo`);
const sorte = (t: string) => (t === 'text/plain' ? 'Note' : t === 'application/pdf' ? 'PDF' : 'Photo');
function vueCoffre(id?: string): Brut {
  if (!coffre.existe) return html`${entete('Coffre', true)}
    <p class="alerte">Si tu oublies ta phrase secrète, personne ne peut récupérer tes documents. Moi non plus.</p>
    <p class="note">Tout est chiffré sur ce téléphone et n’est jamais envoyé. Choisis quatre mots sans lien entre eux, faciles à retenir pour toi. Garde-les aussi sur papier, en lieu sûr.</p>
    <form id="coffre-creer">${champPhrase('phrase', 'Phrase secrète', true)}${champPhrase('encore', 'Encore une fois', true)}<button class="principal">Créer le coffre</button></form>${restauration()}`;
  if (!coffre.ouvert) return html`${entete('Coffre', true)}<form id="coffre-ouvrir">${champPhrase('phrase', 'Phrase secrète')}<button class="principal">Ouvrir</button></form><p class="note">Le coffre se referme seul après 3 minutes sans toucher l’écran.</p>`;
  const d = id ? coffre.documents.find((x) => x.id === id) : null;
  if (d) return html`${entete(d.nom, true)}<div id="piece"><p class="note">Ouverture…</p></div><button class="discret" data-a="effacer-piece" data-v="${d.id}">Effacer ce document</button>`;
  const l = coffre.documents, sauve = pref('coffreSauve', 0);
  return html`${entete('Coffre', true)}
    <div class="deux"><button class="principal" data-a="coffre-photo">Prendre une photo</button><button data-a="coffre-fichier">Choisir un fichier</button></div><button class="large" data-a="coffre-note">Écrire une note</button>
    ${l.length ? html`<ul class="liste">${l.map((x) => html`<li><a class="ligne" href="#/coffre/${x.id}"><span><b>${x.nom}</b><small>${sorte(x.type)}, ${poids(x.taille)}</small></span>${ico('suite')}</a></li>`)}</ul>` : html`<p class="note">Passeport, permis, carte d’assurance maladie, assurances, ordonnances, bail, numéros importants.</p>`}
    <p class="note">Si tu choisis une photo de ta galerie, l’original y reste en clair. Efface-le de la galerie et de sa corbeille.</p>
    <h2>Sauvegarde</h2><p class="${sauve ? 'note' : 'alerte'}">${sauve ? `Dernière copie : ${new Date(sauve).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', year: 'numeric' })}.` : 'Aucune copie. Si tu perds ce téléphone, tu perds tout.'}</p>
    <button class="large" data-a="coffre-sauver" ${l.length ? '' : 'disabled'}>Enregistrer une copie chiffrée</button>
    ${restauration()}
    <details><summary>Changer la phrase secrète</summary><form id="coffre-changer">${champPhrase('ancienne', 'Phrase actuelle')}${champPhrase('phrase', 'Nouvelle phrase', true)}${champPhrase('encore', 'Encore une fois', true)}<button>Changer</button></form><p class="note">Tes anciennes copies garderont l’ancienne phrase.</p></details>
    <button class="large" data-a="coffre-fermer">Verrouiller maintenant</button>`;
}
let urlPiece = '';
function libererPiece() { if (urlPiece) URL.revokeObjectURL(urlPiece); urlPiece = ''; }
async function montrerPiece(id: string) {
  const d = coffre.documents.find((x) => x.id === id), c = $('#piece'); if (!d || !c) return;
  try {
    const o = await coffre.contenu(id);
    if (!c.isConnected) return;
    if (d.type === 'text/plain') c.innerHTML = html`<p class="texte-piece">${new TextDecoder().decode(o)}</p>`.s;
    else if (d.type === 'application/pdf') { c.innerHTML = ''; await (await import('./ui/pdf')).dessinerPdf(o, c); }
    else { libererPiece(); urlPiece = URL.createObjectURL(new Blob([o], { type: 'image/jpeg' })); c.innerHTML = html`<img src="${urlPiece}" alt="${d.nom}">`.s; }
  } catch (e) { if (c.isConnected) c.innerHTML = html`<p class="alerte">Ce document ne s’ouvre pas. ${(e as Error).message}</p>`.s; }
}
let aGarder: File | null = null;
/** Le sélecteur reste hors de la page : elle peut se redessiner pendant que l'appareil photo est ouvert. */
function choisirPiece(photo: boolean) {
  const i = document.createElement('input');
  i.type = 'file'; i.accept = photo ? 'image/*' : 'image/*,application/pdf'; if (photo) i.setAttribute('capture', 'environment');
  i.addEventListener('change', () => { if (!i.files?.[0]) return; aGarder = i.files[0]; feuille(html`<h2>Donner un nom</h2><form id="piece-nom"><label>Nom<input name="nom" required maxlength="60" placeholder="Passeport"></label><button class="principal">Mettre au coffre</button></form>`); });
  i.addEventListener('cancel', () => void coffre.nettoyer());
  coffre.vaChoisir(); i.click();
}
coffre.surBesoins = () => rappel.doses(prochainesPermises(lesDoses()));
coffre.surFermeture = () => { aGarder = null; if (route()[0] === 'coffre' || (route()[0] === 'famille' && route()[1])) dessiner(); };
/** Montre une erreur au lieu de la laisser se perdre, et empêche un double envoi. */
async function essayer(f: HTMLFormElement | HTMLElement, action: () => Promise<void>) {
  const b = f instanceof HTMLFormElement ? f.querySelector('button')! : f, t = b.textContent;
  b.setAttribute('disabled', ''); b.textContent = 'Un instant…';
  try { await action(); } catch (e) { avis((e as Error).message); } finally { b.removeAttribute('disabled'); b.textContent = t; }
}
const nouvellePhrase = (d: Record<string, string>) => { const x = defautPhrase(d.phrase) || (d.phrase === d.encore ? '' : 'Les deux phrases ne sont pas pareilles.'); if (x) throw new Error(x); };

// ------------------------------------------------------------------ Messages
const ETATS: Record<EtatMsg, string> = { envoi: 'Envoi…', envoye: 'Envoyé', 'recu-par': 'Reçu', 'sans-reponse': 'Aucun accusé de réception', echec: 'Pas envoyé', entrant: '' };
function vueMessages(onglet: string, fil?: string): Brut {
  if (fil) return vueFil(onglet, fil);
  if (!bluetooth) return html`${entete('Messages')}<p class="note">Cette version ne peut pas utiliser le Bluetooth. Installe ces deux apps gratuites pendant que tu as du réseau : elles écrivent sans réseau.</p>
    <ul class="liste"><li><a class="ligne" href="https://apps.apple.com/app/id6748219622" target="_blank" rel="noopener"><span><b>bitchat</b><small>Aux cells proches, par Bluetooth</small></span>${ico('suite')}</a></li>
    <li><a class="ligne" href="https://apps.apple.com/app/id6742354151" target="_blank" rel="noopener"><span><b>MeshCore</b><small>Au loin, avec une petite radio MeshCore à toi</small></span>${ico('suite')}</a></li></ul>
    <button class="principal large" data-a="envoyer-position">${ico('envoyer')}Partager ma position</button><p class="note">Ouvre le partage du téléphone : texto, courriel ou copie à coller dans bitchat.</p>`;
  const loin = onglet !== 'proches';
  return html`${entete('Messages')}<div class="onglets" role="group" aria-label="Réseau"><a href="#/messages" ${loin ? html`aria-current="true"` : ''}><b>Au loin</b><small>Radio MeshCore</small></a><a href="#/messages/proches" ${!loin ? html`aria-current="true"` : ''}><b>Proches</b><small>Bluetooth, bitchat</small></a></div>
    ${aEnvoyer ? html`<p class="appel">Choisis à qui envoyer ta position.<button data-a="annuler-envoi">Annuler</button></p>` : ''}
    ${loin ? listeLoin() : listeProches()}`;
}
function listeLoin(): Brut {
  const a = radio.appareil;
  if (!a) return html`<section class="vide"><p>Aucune radio jumelée. Il te faut un appareil MeshCore avec le firmware « Companion Bluetooth ». Visse l’antenne avant de l’allumer : émettre sans antenne peut l’abîmer.</p><button class="principal" data-a="jumeler">Jumeler mon companion</button>${radio.erreur ? html`<p class="alerte">${radio.erreur}</p>` : ''}</section>`;
  const st = { absent: 'Déconnecté', connexion: 'Connexion…', reconnexion: 'Hors de portée, nouvel essai…', connecte: 'Connecté' }[radio.statut];
  const der = (f: string) => radio.messages.filter((m) => m.fil === f).at(-1);
  const rang = (f: string, nom: string, sous: string) => { const n = radio.nonLus(f), d = der(f); return html`<li><a class="ligne" href="#/messages/loin/${encodeURIComponent(f)}"><span><b>${nom}</b><small>${d ? d.texte : sous}</small></span>${n ? html`<b class="pastille">${n}</b>` : ico('suite')}</a></li>`; };
  const gens = radio.contacts.filter((c) => c.type === 1 || c.type === 3), rep = radio.contacts.filter((c) => c.type === 2);
  const connus = new Set([...radio.canaux.map((c) => 'k:' + c.idx), ...gens.map((c) => radio.filContact(c))]);
  const vieux = [...new Set(radio.messages.map((m) => m.fil))].filter((f) => !connus.has(f));
  return html`<div class="appareil"><span><b>${radio.moi?.nom ?? a.nom}</b><small>${st}${radio.batterie ? `, pile ${(radio.batterie / 1000).toFixed(2).replace('.', ',')} V` : ''}</small></span>
      ${radio.statut === 'absent' ? html`<button data-a="connecter">Connecter</button>` : html`<button data-a="deconnecter">Déconnecter</button>`}</div>
    ${radio.erreur ? html`<p class="alerte">${radio.erreur}</p>` : ''}
    ${radio.canaux.length ? html`<h2>Canaux</h2><ul class="liste">${radio.canaux.map((c) => rang('k:' + c.idx, c.nom, 'Tout le monde sur ce canal te lit'))}</ul>` : ''}
    ${gens.length ? html`<h2>Contacts</h2><ul class="liste">${gens.map((c) => rang(radio.filContact(c), c.nom, c.vu ? `Vu ${heure(c.vu)}` : 'Jamais entendu'))}</ul>` : ''}
    ${vieux.length ? html`<h2>Anciennes conversations</h2><ul class="liste">${vieux.map((f) => rang(f, nomFil(f), ''))}</ul>` : ''}
    ${radio.statut === 'connecte' ? html`<p class="note">${rep.length ? `${rep.length} répéteur${rep.length > 1 ? 's' : ''} connu${rep.length > 1 ? 's' : ''}. ` : ''}Pour apparaître chez les autres, annonce-toi.</p>
      <div class="deux"><button data-a="annoncer">M’annoncer</button>${gps.fix ? html`<button data-a="annoncer" data-v="pos">M’annoncer avec ma position</button>` : ''}</div>` : ''}
    <ul class="liste"><li><a class="ligne" href="#/relais"><span><b>Où ma radio passe</b><small>Les relais qui répondent, notés en roulant</small></span>${ico('suite')}</a></li></ul>
    <button class="discret" data-a="oublier">Oublier ce companion</button>`;
}
function listeProches(): Brut {
  if (!proches.disponible) return html`<p class="vide">Les messages entre cells proches marchent seulement dans l’app installée sur Android.</p>`;
  const e = proches.etat;
  if (!e.actif) return html`<section class="vide"><p>Parle sans réseau ni radio aux gens autour de toi qui ont cette app ou bitchat. Portée : quelques dizaines de mètres, plus loin si d’autres cells relaient.</p>
    <form id="demarrer-proches"><label>Ton nom, visible par les autres<input name="nom" maxlength="32" required value="${proches.nom}"></label><button class="principal">Activer</button></form>${proches.erreur ? html`<p class="alerte">${proches.erreur}</p>` : ''}</section>`;
  const der = (id: string | null) => e.messages.filter((m) => m.avec === id).at(-1)?.texte;
  const absents = [...new Set(e.messages.filter((m) => m.prive && m.avec).map((m) => m.avec!))].filter((i) => !e.pairs.some((p) => p.fil === i));
  return html`<div class="appareil"><span><b>${proches.nom}</b><small>${e.pairs.length ? `${e.pairs.length} à portée` : 'Personne à portée pour l’instant'}</small></span><button data-a="arreter-proches">Arrêter</button></div>
    <ul class="liste"><li><a class="ligne" href="#/messages/proches/tous"><span><b>Tout le monde autour</b><small>${der(null) ?? 'Message public'}</small></span>${ico('suite')}</a></li>
    ${e.pairs.map((p) => html`<li><a class="ligne" href="#/messages/proches/${encodeURIComponent(p.fil)}"><span><b>${p.nom}</b><small>${der(p.fil) ?? (p.direct ? 'À portée directe' : 'Relayé par un autre cell')}</small></span>${ico('suite')}</a></li>`)}
    ${absents.map((i) => html`<li><a class="ligne" href="#/messages/proches/${encodeURIComponent(i)}"><span><b>${nomPair(i)}</b><small>Hors de portée</small></span>${ico('suite')}</a></li>`)}</ul>
    <p class="note">Le Bluetooth reste actif en arrière-plan et use la batterie. Arrête-le quand tu es seul.</p>`;
}
const nomPair = (id: string) => proches.etat.pairs.find((p) => p.fil === id)?.nom ?? proches.etat.messages.find((m) => m.avec === id && !m.moi)?.de ?? id.slice(0, 8);
function nomFil(f: string): string {
  if (f.startsWith('k:')) return radio.canaux.find((c) => 'k:' + c.idx === f)?.nom ?? `Canal ${f.slice(2)}`;
  return radio.contacts.find((c) => radio.filContact(c) === f)?.nom ?? radio.messages.find((m) => m.fil === f && m.etat === 'entrant')?.de ?? f.slice(2, 10);
}
function vueFil(onglet: string, fil: string): Brut {
  const loin = onglet === 'loin';
  const nom = loin ? nomFil(fil) : fil === 'tous' ? 'Tout le monde autour' : nomPair(fil);
  return html`<div class="fil">${entete(nom, true)}${fil.startsWith('k:') || fil === 'tous' ? html`<p class="note">Public : tout le monde à portée peut lire.</p>` : ''}
    <div id="bulles">${bulles(onglet, fil)}</div>
    <form id="composer"><textarea name="t" rows="2" aria-label="Message" placeholder="Qui, où, état, prochain contact">${aEnvoyer}</textarea><div><small id="reste"></small><button type="button" data-a="inserer-position">${ico('position')}Position</button><button class="principal">Envoyer</button></div></form></div>`;
}
const prevu = (t: string, temps: number) => { const x = lireIntention(t, temps); return x?.type === 'plan' ? x.id : ''; };
function bulles(onglet: string, fil: string): Brut {
  const l: (Pick<Message, 'id' | 'de' | 'texte' | 'temps'> & { moi: boolean; etat: string; rate: boolean })[] = onglet === 'loin'
    ? radio.messages.filter((m) => m.fil === fil).map((m) => ({ ...m, moi: m.etat !== 'entrant', etat: ETATS[m.etat], rate: m.etat === 'echec' || m.etat === 'sans-reponse' }))
    : proches.etat.messages.filter((m) => m.avec === (fil === 'tous' ? null : fil)).map((m) => ({ ...m, etat: m.etat ?? '', rate: false }));
  if (!l.length) return html`<p class="vide">Aucun message. Écris le premier.</p>`;
  return html`${l.map((m) => { const p = extrairePosition(m.texte); return html`<div class="bulle ${m.moi ? 'moi-dit' : ''}">${m.moi ? '' : html`<b>${m.de}</b>`}<p>${m.texte}</p>${p ? prevu(m.texte, m.temps) ? html`<a class="bouton" href="#/carte/intention/${encodeURIComponent(`${m.moi ? 'moi' : fil}|${prevu(m.texte, m.temps)}`)}">${ico('carte')}Voir sur la carte</a>` : html`<button data-a="voir" data-v="${p.lat},${p.lon}">${ico('carte')}Voir sur la carte</button>` : ''}
    <small>${heure(m.temps)}${m.etat ? `, ${m.etat.toLowerCase()}` : ''}</small>${m.rate ? html`<button data-a="renvoyer" data-v="${m.id}">Renvoyer</button>` : ''}</div>`; })}`;
}
function compterReste() {
  const r = route(), t = $<HTMLTextAreaElement>('#composer textarea'), s = $('#reste');
  if (!t || !s || r[1] !== 'loin') return;
  const n = radio.limite(r[2]) - octets(t.value);
  s.textContent = n < 0 ? `Trop long de ${-n}` : `${n} restants`;
  s.classList.toggle('trop', n < 0);
}

// ------------------------------------------------------------------ Carte
async function montrerCarte(sous?: string, arg?: string, nom?: string, genre?: string) {
  $('#carte').hidden = false;
  ui ??= await import('./ui/carte');
  if (route()[0] !== 'carte') return;
  await ui.creerCarte($('#carte'), mode !== 'bugout', (p) => { if (route()[1] === 'annoncer') aller(`#/intention/${p.lat.toFixed(5)},${p.lon.toFixed(5)}`); else feuillePoint(p); }, majBarre);
  marquer();
  if (sous === 'route' || (guidageActif() && !sous)) { ouvrirRoute(ui, arg, nom); return; }
  quitterRoute(); if (sous !== 'voir') ui.poserEpingle(null);
  if (sous === 'zones') feuilleZones();
  else if (sous === 'ajouter') avis('Garde le doigt appuyé sur la carte pour placer le point.');
  else if (sous === 'annoncer') avis('Garde le doigt appuyé à l’endroit où tu vas.');
  else if (sous === 'intention' && arg) { const v = lesIntentions().find((x) => x.cle === arg); if (v) ui.allerA(v.pos); feuilleIntention(arg); }
  else if (sous === 'danger' && arg) { const d = recus().find((x) => x.cle === arg); if (d) ui.allerA(d.pos); feuilleDanger(arg); }
  else if (sous === 'relais') { const m = pointsRelais(); if (m.length) ui.cadrer([Math.min(...m.map((p) => p.lon)) - 0.004, Math.min(...m.map((p) => p.lat)) - 0.003, Math.max(...m.map((p) => p.lon)) + 0.004, Math.max(...m.map((p) => p.lat)) + 0.003]); }
  else if (sous === 'voir' && arg) { const [lat, lon] = arg.split(',').map(Number); montrerLieu({ lat, lon }, nom, genre); }
  else if (sous === 'trajet') { const t = (arg === 'cours' ? trace.points : trace.gardes.find((x) => x.id === arg)?.points) ?? []; ui.poserChemin(t); if (t.length) ui.cadrer([Math.min(...t.map((p) => p[2])), Math.min(...t.map((p) => p[1])), Math.max(...t.map((p) => p[2])), Math.max(...t.map((p) => p[1]))]); }
  $('#vue').innerHTML = html`<div class="outils"><button class="rond" data-a="centrer" aria-label="Me localiser">${ico('position')}</button><button class="rond" data-a="point-ici" aria-label="Ajouter un point à ma position">${ico('point')}</button><button class="rond" data-a="zones" aria-label="Cartes hors ligne">${ico('telecharger')}</button></div><div class="barre" id="barre"></div>`.s;
  majBarre();
}
function poserZones() { ui?.poserZones(listeZones, trous(listeZones), (i) => comblerTrou(i)); }
const cheminVisible = () => (trace.retour ? trace.aSuivre() : trace.points);
function marquer() { poserZones(); ui?.poserRelais(route()[1] === 'relais' ? pointsRelais() : [], feuilleRelais); if (route()[1] !== 'trajet') ui?.poserChemin(cheminVisible()); ui?.poserMarques(points, radio.contacts.map((c) => { const r = positionsRecues(radio.messages, c); return r ? { ...c, pos: r.pos, nom: c.type === 1 ? `${c.nom}, ${heure(r.temps)}` : c.nom } : c; }), marquesIntentions(), (t, id) => { if (t === 'intention') { feuilleIntention(id); degager(lesIntentions().find((x) => x.cle === id)?.pos); } else if (t === 'danger') { feuilleDanger(id); degager(recus().find((x) => x.cle === id)?.pos); } else if (t === 'point') { const p = points.find((x) => x.id === id)!; feuillePoint(p, p.id); } else { const c = radio.contacts.find((x) => x.cle === id)!; feuilleContact(c.cle); } }, recus()); }
function majBarre() {
  const b = $('#barre'); if (!b) return;
  const f = gps.fix, d = dest();
  b.innerHTML = html`${route()[1] === 'relais' ? legendeRelais() : gps.erreur ? html`<span class="alerte">${gps.erreur}</span>` : f ? html`<span><b>${fmtPos(f)}</b><small>${estRecent(f) ? `Précis à ${Math.round(f.precision)} m` : `Position de ${heure(f.temps)}`}${d ? `. ${d.nom} : ${ou(f, d)}` : ''}</small></span><button data-a="envoyer-position">${ico('envoyer')}Envoyer</button>` : html`<span>${gps.actif ? 'Recherche du signal GPS…' : 'Touche la cible pour te localiser.'}</span>`}`.s;
}
/** Sur la carte, la feuille se baisse; refaite avec le même titre, elle reste où la personne l'a mise. */
function feuille(c: Brut) {
  const f = $('#feuille'), titre = () => f.querySelector('h2')?.textContent, avant = f.hidden ? null : titre(), carte = route()[0] === 'carte';
  f.innerHTML = html`${carte ? poignee : ''}<button class="rond ferme" data-a="fermer" aria-label="Fermer">${ico('fermer')}</button>${c}`.s; f.hidden = false;
  if (!carte || avant !== titre()) f.classList.remove('basse');
  if (avant !== titre()) f.scrollTop = 0; // Une fiche s'ouvre par le haut, même si la précédente était descendue.
}
/** Garde le point visible au-dessus de la feuille qui vient de s'ouvrir. */
const degager = (p?: Pos | null) => { const f = $('#feuille'); if (p && !f.hidden && route()[0] === 'carte') ui?.degager(p, f.getBoundingClientRect().top); };
const fermer = () => { $('#feuille').hidden = true; $('#feuille').classList.remove('basse'); $('#feuille').innerHTML = ''; };
async function envoyerTexte(t: string, copie: string) {
  if (await partager(t)) return;
  try { await navigator.clipboard.writeText(t); avis(copie); } catch { feuille(html`<h2>Copie ce texte</h2><textarea rows="12" readonly>${t}</textarea>`); }
}
const NOM_FICHIER = 'partage-survie.txt';
let fichierPret = '';
const INVITATION = `Voici Survie, une app de crise qui marche sans réseau : premiers soins, carte, inventaire. Pour Android 8 ou plus récent.\n${LIEN}\nOuvre le lien, puis le fichier téléchargé. Android demandera d’autoriser l’installation : c’est normal pour une app hors du Play Store.`;
function feuillePartage() {
  feuille(html`<h2>Partager l’app</h2><p>Le lien donne toujours la dernière version pour Android. Tes données ne partent pas avec.</p>
    <button class="principal large" data-a="partager-lien">${ico('envoyer')}Envoyer le lien</button>
    <h3>La personne est à côté de toi?</h3><p>Elle vise ce code avec son appareil photo.</p>
    <svg class="qr" viewBox="0 0 ${QR.cote} ${QR.cote}" role="img" aria-label="Code QR du lien" shape-rendering="crispEdges"><path d="${QR.trace}"/></svg>
    <p class="note">Il lui faut du réseau pour télécharger, environ 50 Mo. L’adresse montre le nom du compte GitHub, simonviel. Le lien ne marche pas sur un iPhone.</p>`);
}
const PICTO_LIEU: Record<string, Picto> = { soins: 'soins', pharmacie: 'gr-pharmacie', eau: 'eau', epicerie: 'nourriture', essence: 'i-essence', refuge: 'refuge', secours: 'sirene', danger: 'gr-danger' };
const hautFeuille = () => ($('#feuille').hidden ? innerHeight : $('#feuille').getBoundingClientRect().top);
/** Un endroit venu d'une liste ou d'un message : épingle, toi et lui sur la même vue, et un petit menu. */
function montrerLieu(p: Pos, nom = '', genre = '') {
  const garde = points.find((x) => distance(x, p) < 2), ouvrir = () => { if (garde) feuillePoint(garde, garde.id); else feuilleLieu(p, nom, genre); };
  if (garde) ui!.poserEpingle(null); else ui!.poserEpingle(p, picto(PICTO_LIEU[genre] ?? 'lieux').s, nom, ouvrir);
  ouvrir(); ui!.cadrerLieu(p, hautFeuille());
}
function feuilleLieu(p: Pos, nom: string, genre: string) {
  const f = gps.fix, g: Genre = genre === 'eau' || genre === 'danger' ? genre : 'autre', xy = `${p.lat.toFixed(5)},${p.lon.toFixed(5)}`;
  feuille(html`<h2>${nom || 'Cet endroit'}</h2><p class="note">${f ? ou(f, p) : 'Localise-toi pour voir la distance.'}</p>
    <div class="deux y-aller"><a class="bouton principal" href="${lienRoute(p, nom)}">${picto('petites-routes')}Y aller</a><button data-a="${nom ? 'lieu-garder' : 'lieu-nommer'}" data-v="${p.lat},${p.lon}" data-n="${nom}" data-g="${g}">${ico('point')}Enregistrer</button></div>
    <details><summary>Plus</summary><p class="note">${fmtPos(p)}</p><a class="bouton large" href="#/intention/${xy}/${encodeURIComponent(nom)}">Annoncer que j’y vais</a><button class="large" data-a="danger-ici" data-v="${p.lat},${p.lon}">Signaler un danger ici</button><a class="bouton large" href="${lienItineraire(p, nom)}">${ico('fleche')}${iphone ? 'Plans' : 'CoMaps'}</a></details>`);
}
function feuillePoint(p: Pos & { nom?: string; genre?: Genre }, id?: string) {
  const f = gps.fix;
  const saisie = html`<form id="point" data-id="${id ?? ''}" data-lat="${p.lat}" data-lon="${p.lon}"><fieldset><legend>Type</legend>${Object.entries(GENRES).map(([k, t]) => html`<label class="puce"><input type="radio" name="genre" value="${k}" ${(p.genre ?? (points.some((x) => x.genre === 'ralliement') ? 'autre' : 'ralliement')) === k ? 'checked' : ''}><span>${t}</span></label>`)}</fieldset>
    <label>Nom<input name="nom" maxlength="40" value="${p.nom ?? ''}" placeholder="Chalet de Marc"></label><button class="principal">Enregistrer</button></form>`;
  // Un point déjà noté s'ouvre court, pour laisser voir la carte.
  feuille(html`<h2>${id ? p.nom : 'Nouveau point'}</h2><p class="note">${fmtPos(p)}${f ? ` : ${ou(f, p)}` : ''}</p>${id ? boutonItineraire(p, p.nom) : saisie}
    <a class="bouton large" href="#/intention/${p.lat.toFixed(5)},${p.lon.toFixed(5)}/${encodeURIComponent(p.nom ?? '')}">Annoncer que j’y vais</a>${id ? suiteDanger(id) : html`<button class="large" data-a="danger-ici" data-v="${p.lat},${p.lon}">Signaler un danger ici</button>`}${!id && p.nom ? boutonItineraire(p, p.nom) : ''}${id ? html`<button class="large" data-a="destination" data-v="${id}">En faire ma destination</button><details><summary>Modifier ou effacer</summary>${saisie}<button class="large" data-a="effacer-point" data-v="${id}">Effacer le point</button></details>` : ''}`);
  if (!id) ui?.poserEpingle(p, picto('lieux').s, 'Nouveau point', () => feuillePoint(p));
  degager(p);
}
function feuilleContact(cle: string) {
  const c0 = radio.contacts.find((x) => x.cle === cle)!, r = positionsRecues(radio.messages, c0), c = avecPos(c0), f = gps.fix;
  feuille(html`<h2>${c.nom}</h2><p class="note">${fmtPos(c.pos!)}${f ? ` : ${ou(f, c.pos!)}` : ''}. ${r ? `Position de ${heure(r.temps)}.` : ''}</p>${c.type !== 2 ? html`<a class="bouton principal" href="#/messages/loin/${encodeURIComponent(radio.filContact(c))}">Écrire</a>` : html`<p>Répéteur : il relaie les messages.</p>`}${boutonItineraire(c.pos!, c.nom)}`);
  degager(c.pos);
}
/** Cadre la carte sur un trou et propose de le télécharger. */
function comblerTrou(i: number) {
  const t = trous(listeZones)[i]; if (!t) return;
  ui?.cadrer(t.bbox);
  feuilleZones(`${t.de} à ${t.vers}`.slice(0, 40));
}
function blocTrous(): Brut {
  const l = trous(listeZones), vagues = listeZones.filter((z) => !detaillee(z));
  if (listeZones.length < 2) return html``;
  return html`${l.length ? html`<h3>${l.length === 1 ? 'Un trou' : `${l.length} trous`} entre tes zones</h3><ul class="liste zones">${l.map((t, i) => html`<li><span class="ligne"><span><b>${fmtDistance(t.metres)}</b><small>Entre ${t.de} et ${t.vers}</small></span></span><button data-a="trou" data-v="${i}">Combler</button></li>`)}</ul>` : html`<p class="note">Tes zones détaillées se touchent toutes, sans trou.</p>`}
    ${vagues.length ? html`<p class="alerte">Sans les sentiers ou incomplète : ${vagues.map((z) => z.nom).join(', ')}.</p>` : ''}
    <button data-a="voir-zones">Voir toutes mes zones sur la carte</button>`;
}
/** Zones d'avant la 0.38, ou restées sans leurs maisons. */
const sansMaisons = () => listeZones.filter((z) => manqueA(z, 'maisons'));
function feuilleZones(nom = '') {
  if (!ui) return;
  let choix = html``;
  if (dl) choix = html`<p class="reste-vu"><b>${dl.quoi ? `${NOM_AJOUT[dl.quoi]}, ` : ''}${dl.nom}</b> : ${dl.a.total ? `${dl.a.faites} sur ${dl.a.total} morceaux, ${(dl.a.octets / 1048576).toFixed(1).replace('.', ',')} Mo` : 'préparation'}${attenteDl.length ? `. Ensuite : ${attenteDl.length} ${attenteDl.length > 1 ? 'autres' : 'autre'}` : ''}</p>${dl.a.total ? html`<progress value="${dl.a.faites}" max="${dl.a.total}"></progress>` : html`<progress></progress>`}<button data-a="stop-dl">Arrêter</button>`;
  else {
    const p = planifier(ui.visible());
    choix = html`<p>La partie visible de la carte sera gardée sur ton cell. Détail obtenu : <b>${detail(p.zoom)}</b>.</p>${p.zoom < 14 ? html`<p class="alerte">Zone trop grande pour avoir les sentiers.</p><button data-a="rapprocher">Rapprocher pour avoir les sentiers</button>` : ''}
      <form id="zone"><label>Nom de la zone<input name="nom" required maxlength="40" value="${nom}" placeholder="Autour de la maison"></label><button class="principal" ${navigator.onLine ? '' : 'disabled'}>${navigator.onLine ? 'Télécharger cette zone' : 'Réseau requis pour télécharger'}</button></form>`;
  }
  const plates = listeZones.filter((z) => manqueA(z, 'relief')), nues = sansMaisons();
  const bilan = !dl && bilanDl ? html`<p class="${bilanDl.rate ? 'alerte' : 'note'}" id="bilan-dl">${bilanDl.texte}</p>` : '';
  feuille(html`<h2 class="zones-tete">Cartes hors ligne</h2>${bilan}${choix}${!dl && plates.length && navigator.onLine ? html`<button data-a="relief">Ajouter le relief à ${plates.length > 1 ? `mes ${plates.length} zones` : plates[0].nom}</button>` : ''}${!dl && nues.length && navigator.onLine ? html`<button class="large" data-a="maisons">Ajouter les maisons à ${nues.length > 1 ? `mes ${nues.length} zones` : nues[0].nom}</button>` : ''}${blocTrous()}${!dl && zonesOffertes().length ? html`<h3>Zones de ton proche</h3><ul class="liste zones">${zonesOffertes().map((z) => html`<li><span class="ligne"><b>${z.nom}</b></span><button data-a="zone-offerte" data-v="${z.id}" ${navigator.onLine ? '' : 'disabled'}>Télécharger</button></li>`)}</ul>` : ''}${listeZones.length ? html`<p class="note">Le contour de tes zones est tracé sur la carte : ligne pleine si les sentiers y sont, pointillée sinon.</p><ul class="liste zones">${listeZones.map((z) => html`<li><button class="ligne" data-a="voir-zone" data-v="${z.id}"><span><b>${z.nom}</b><small>${detail(z.zoom)}${z.relief ? ', relief' : ''}${z.maisons ? ', maisons' : ''}, ${Math.max(1, Math.round(z.octets / 1048576))} Mo${z.manquantes ? `. Incomplète : ${z.manquantes} morceaux manquent` : ''}</small></span></button>${z.manquantes ? html`<button data-a="completer" data-v="${z.id}">Compléter</button>` : ''}<button data-a="effacer-zone" data-v="${z.id}">Effacer</button></li>`)}</ul>` : ''}`);
}
/** Un seul téléchargement à la fois; ce qu'on demande pendant ce temps attend son tour au lieu d'être ignoré. */
interface Tache { z: { id: string; nom: string; bbox: Bbox }; quoi?: Ajout; muet: boolean; fini: (ok: boolean) => void }
const attenteDl: Tache[] = [];
const NOM_AJOUT: Record<Ajout, string> = { relief: 'Relief', maisons: 'Maisons' };
/** Faux si le téléchargement a été arrêté ou a échoué. */
function lancerZone(z: Tache['z'], quoi?: Ajout, muet = false): Promise<boolean> {
  return new Promise((fini) => {
    const pareille = attenteDl.find((t) => t.z.id === z.id && t.quoi === quoi);
    // Déjà en route en silence : la personne l'a demandé, alors on le lui montre.
    if (dl && dl.id === z.id && dl.quoi === quoi) { dl.muet &&= muet; fini(true); }
    else if (pareille) { pareille.muet &&= muet; const f = pareille.fini; pareille.fini = (ok) => { f(ok); fini(ok); }; }
    else attenteDl.push({ z, quoi, muet, fini });
    if (!muet) { bilanDl = null; $('#feuille').scrollTop = 0; }
    if (!dl) void viderAttente();
    if (!muet) { feuilleZones(); $('#feuille').scrollTop = 0; }
  });
}
let bilanDl: { texte: string; rate: boolean } | null = null;
/** Redessine la feuille des zones si elle est ouverte, sans effacer un nom en train d'être écrit. */
const revoirZones = () => { if (route()[0] === 'carte' && $('#feuille .zones-tete') && !$<HTMLInputElement>('#zone input')?.value) feuilleZones(); };
async function viderAttente() {
  const bons: string[] = [], rates: string[] = []; let vu = false;
  void navigator.storage?.persist?.();
  for (let t = attenteDl.shift(); t; t = attenteDl.shift()) {
    const stop = new AbortController(); let ok = false, dernier = 0;
    dl = { id: t.z.id, nom: t.z.nom, quoi: t.quoi, muet: t.muet, a: { faites: 0, total: 0, octets: 0 }, stop };
    revoirZones();
    const quoi = t.quoi ? `${NOM_AJOUT[t.quoi]}, ${t.z.nom}` : t.z.nom;
    try {
      const r = await telecharger(t.z, (a) => { dl!.a = a; if (Date.now() - dernier > 400) { dernier = Date.now(); revoirZones(); } }, { signal: stop.signal, quoi: t.quoi });
      ok = !r.echecs && !stop.signal.aborted;
      // La carte peut être complète sans les maisons : ne pas dire que tout est raté.
      const carteOk = !t.quoi && !r.manquantes;
      if (!stop.signal.aborted && (ok || carteOk)) bons.push(quoi);
      if (!stop.signal.aborted && !ok) rates.push(`${carteOk ? `Maisons, ${t.z.nom}` : quoi} : ${r.echecs} ${r.echecs > 1 ? 'morceaux manquent' : 'morceau manque'}. ${r.raison ?? 'Limite de 50 Mo atteinte : touche encore pour continuer.'}`);
    } catch (e) { if (!stop.signal.aborted) rates.push(`${quoi} : ${raisonDe(e)}`); }
    vu ||= !dl.muet;
    if (stop.signal.aborted) for (const x of attenteDl.splice(0)) x.fini(false);
    dl = null; listeZones = await zones(); poserZones(); t.fini(ok);
  }
  if (vu && (bons.length || rates.length)) {
    bilanDl = { rate: !!rates.length, texte: [bons.length ? `Prêt hors ligne : ${bons.join('; ')}.` : '', ...rates].filter(Boolean).join(' ') };
    avis(rates.length ? bons.length ? 'Prêt en partie.' : 'Téléchargement incomplet.' : bons.length > 1 ? `${bons.length} téléchargements prêts hors ligne.` : `${bons[0]} : prêt hors ligne.`);
  }
  revoirZones();
}

// ------------------------------------------------------------------ Rendu
function dessiner(garderDefil = false) {
  if (estMode(route()[0]) && route()[0] !== mode) { mode = route()[0] as Mode; setPref('mode', mode); }
  const [r, a, b] = route(), v = $('#vue'), y = v.scrollTop;
  dessinerCadre();
  document.body.dataset.vue = r === 'messages' && b ? 'fil' : r ? (estMode(r) ? 'accueil' : r) : 'ouverture';
  poserRoue();
  if (r === 'mission') majMission();
  if (r === 'carte') { void montrerCarte(a, b, route()[3], route()[4]); return; }
  $('#carte').hidden = true; quitterRoute();
  if (!garderDefil) fermer();
  const vues: Record<string, () => Brut> = { '': vueOuverture, preparation: vueAccueil, panne: vueAccueil, bugout: vueAccueil, mission: vueMission, listes: () => vueListes(a), depart: () => vueDepart(a, b), lieux: vueLieux, route: vueRoute, vehicules: vueVehicules, trajet: vueTrajet, plan: () => vuePlan(a), proches: () => vueMesProches(a, b), relais: vueRelais, guides: () => vueGuides(a), guide: () => vueGuide(a), urgence: vueUrgence, sinistres: vueSinistres, intention: () => vueIntention(a, b), outils: () => vueOutils(a), journal: vueJournal, fiche: vueFiche, livres: vueLivres, notice: () => vueNotice(a), radio: vueRadio, inventaire: () => vueInventaire(a, b), sacs: vueSacs, coffre: () => vueCoffre(a), famille: () => vueFamille(a), messages: () => vueMessages(a ?? 'loin', b) };
  // Un guide ouvert ne se redessine pas : la page lue resterait blanche.
  if (garderDefil && r === 'notice' && $('#notice')?.dataset.id === a) return;
  v.innerHTML = (vues[r] ?? vueOuverture)().s;
  if (viseur) { $('#viseur')?.append(viseur.video); void viseur.video.play().catch(() => {}); }
  v.scrollTop = garderDefil ? y : 0;
  coffre.secret(r === 'coffre' || (r === 'famille' && !!a));
  libererPiece();
  if (r === 'notice') void montrerNotice(a);
  if (r === 'lieux') void chercherLieux();
  void mesImages();
  if (r === 'intention') apercu();
  if (r === 'guide' && !garderDefil) void chercherCroixRouge();
  if (r === 'coffre' && a && coffre.ouvert) void montrerPiece(a);
  if (r === 'messages' && b) { const l = $('#bulles'); l.scrollTop = l.scrollHeight; compterReste(); if (a === 'loin') void radio.marquerLu(b); }
}
let dessinPrevu = false;
/** Rafraîchit après un changement de données, sans effacer ce que la personne écrit. */
function rafraichir() {
  if (dessinPrevu) return;
  dessinPrevu = true;
  requestAnimationFrame(() => {
    dessinPrevu = false;
    const [r, a, b] = route();
    surQuestion(); majQuestions();
    if (r === 'carte') { dessinerCadre(); marquer(); majBarre(); majFeuille(); return; }
    if ((r === 'mission' || !r) && !document.querySelector('#vue [data-sur], #vue details[open]')) { dessiner(true); return; }
    if (r === 'messages' && b) {
      dessinerCadre();
      const l = $('#bulles'); if (!l) return;
      const bas = l.scrollHeight - l.scrollTop - l.clientHeight < 60;
      l.innerHTML = bulles(a, b).s;
      if (bas) l.scrollTop = l.scrollHeight;
      if (a === 'loin' && !document.hidden) void radio.marquerLu(b);
      return;
    }
    // Un « Toucher encore pour confirmer » ne doit pas s'effacer parce qu'un message arrive.
    if (document.querySelector('#vue [data-sur]')) { dessinerCadre(); return; }
    if ((r === 'messages' && !document.activeElement?.closest('form')) || ((r === 'proches' || r === 'relais') && !document.querySelector('#vue form'))) dessiner(true);
    else dessinerCadre();
  });
}

function rythme() {
  if (metronome) { clearInterval(metronome); metronome = null; return; }
  // Sans ça, le bouton silencieux de l'iPhone coupe le rythme.
  const session = (navigator as { audioSession?: { type: string } }).audioSession; if (session) session.type = 'playback';
  const ctx = new AudioContext(); let n = 0;
  const coup = () => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    // Le 30e coup est plus aigu : moment des deux insufflations.
    o.frequency.value = ++n % 30 === 0 ? 1320 : 880;
    g.gain.setValueAtTime(0.6, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.09);
    navigator.vibrate?.(40);
  };
  coup(); metronome = setInterval(coup, 60000 / 110);
}

type Action = (v: string, el: HTMLElement) => void | Promise<void>;
const ACTIONS: Record<string, Action> = {
  mode: (v) => { mode = v as Mode; setPref('mode', mode); aller(mode === 'bugout' && !depart.enRoute() ? '#/depart' : accueil()); },
  'roue-fermer': () => fermerRoue(),
  retour: () => { if (history.length > 1) history.back(); else aller(accueil()); },
  coche: (v) => { if (coches.has(v)) coches.delete(v); else coches.add(v); setPref('coches', [...coches]); dessiner(true); },
  decocher: (v) => { const ids = PHASES[v as Crise].flatMap((p) => p.taches.map((t) => t.id)); coches = new Set([...coches].filter((c) => !ids.includes(c))); setPref('coches', [...coches]); dessiner(true); },
  'rdv-radio': async (v) => {
    const t = +v, p = plan.lire();
    if (t && !(await rappel.permettre())) { avis('Les avis sont bloqués. Permets-les dans les réglages Android de Survie.'); return; }
    await signaux.aviser(t && Math.max(Date.now() + 1000, t - 3 * 60_000), 'Rendez-vous radio', `À ${t ? aRdv(t) : ''}${p.radioCanal ? `, ${p.radioCanal}` : ''}. Allume ta radio.`, 7); setPref('rdvRadio', t); dessiner(true);
  },
  'debut-panne': (v) => { debutPanne = Date.now() - +v * 36e5; setPref('debutPanne', debutPanne); dessiner(true); },
  'fin-panne': () => { debutPanne = null; setPref('debutPanne', null); dessiner(true); },
  gps: async () => { if (guidageActif()) { aller('#/carte/route'); return; } await (gps.actif && !gps.auto ? arreterGps() : demarrerGps()); if (surAccueil()) majIci(); },
  abaisser: (_, e) => abaisser(e),
  urgence: () => feuilleUrgence(),
  'trajet-debut': (_, e) => essayer(e, async () => { await trace.demarrer(); avis(surWeb ? 'Trajet commencé. Garde l’app ouverte à l’écran.' : 'Trajet commencé. Tu peux éteindre l’écran.'); }),
  'trajet-pause': async () => { await trace.arreter(); },
  'trajet-jeter': async (_, e) => { if (confirmer(e)) { delete e.dataset.sur; await trace.jeter(); } },
  'trajet-retour': async (v) => { trace.revenir(v || null); if (v) { await demarrerGps(); aller(sortie ? '#/mission' : '#/bugout'); } },
  'trajet-effacer': async (v, e) => { if (confirmer(e)) { delete e.dataset.sur; await trace.effacer(v); } },
  'plan-partager': async () => { const t = plan.texte(plan.lire()); await envoyerTexte(t, 'Plan copié. Colle-le dans un texto ou un courriel.'); },
  'mon-etat': async (v, el) => {
    const actif = position.actif() && position.quoi() !== 'position';
    // Un appel à l'aide lancé du bout du doigt inquiéterait tout le monde.
    if (v === 'aide' && actif && !confirmer(el.querySelector('b')!)) return;
    const fini = position.dire(v as Etat);
    if (!route()[1] || !document.querySelector('#position-auto')) dessiner(true); else { const e = document.querySelector('.mon-etat')!; e.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === el))); }
    avis(actif ? 'Je l’envoie maintenant.' : position.actif() ? 'Noté. Tu envoies seulement ta position : arrête puis recommence pour ajouter ton état.' : 'Noté sur ce cell. Choisis maintenant à qui l’envoyer.');
    await fini;
  },
  'position-stop': () => position.arreter(),
  'position-maintenant': () => position.envoyer(),
  'je-pars': () => { mode = 'bugout'; setPref('mode', mode); aller('#/depart'); },
  ...ACTIONS_OUTILS, ...ACTIONS_DEPART, ...ACTIONS_JOURNAL, ...ACTIONS_INTENTIONS, ...ACTIONS_MISSION, ...ACTIONS_APPEL, ...ACTIONS_ALERTE,
  ...ACTIONS_ROUTES, ...ACTIONS_VEHICULES,
  'qr-lire': () => lireCamera(),
  'qr-fin': () => { finQr(); dessiner(); },
  'partage-renvoyer': async () => { if (!(await partager(enMessage(fichierPret)))) await envoyerTexte(enMessage(fichierPret), 'Message copié. Colle-le dans Messenger.'); },
  'partage-fichier': () => partagerFichier(NOM_FICHIER, fichierPret),
  'partage-coller': async () => { const t = await coller(); if (t && estPartage(t)) { await ouvrirPartage(t); return; } feuille(html`<h2>Coller le message</h2>${t ? html`<p>Ce que tu as copié n’est pas un partage de Survie.</p>` : ''}<form id="partage-colle"><label>Le message au complet<textarea name="t" rows="6" required></textarea></label><button class="principal">Ouvrir</button></form>`); },
  'partage-refuser': () => { recu = null; arrive = null; aller('#/proches'); },
  'partage-accepter': async () => { const { p, f } = recu!; recu = null; await partage.appliquer(p, f, listeZones); void rappel.suivre(); const z = zonesOffertes().length; aller('#/proches'); avis(`Ajouté.${z ? ` ${z > 1 ? `${z} zones` : 'Une zone'} de carte à télécharger : Carte, Cartes hors ligne.` : ''}`); },
  'partage-annuler': async () => { await partage.annuler(); void rappel.suivre(); dessiner(true); avis('Remis comme avant.'); },
  'zone-offerte': async (v) => { const z = zonesOffertes().find((x) => x.id === v); if (z && (await lancerZone(z))) { partage.oublierZone(z.id); feuilleZones(); } },
  'partager-app': () => feuillePartage(),
  'essai-avis': async () => { avis(await rappel.essayer() ? 'Premier avis envoyé. Verrouille ton cell : le deuxième arrive dans 1 à 2 minutes.' : 'Les avis sont bloqués. Permets-les dans les réglages Android de Survie.'); },
  'partager-lien': () => envoyerTexte(INVITATION, 'Lien copié. Colle-le dans un texto ou un courriel.'),
  'plan-coller': () => feuille(html`<h2>Coller un plan reçu</h2><form id="plan-recu"><label>Le message au complet<textarea name="t" rows="6" required></textarea></label>${plan.existe() ? html`<p class="alerte">Il remplacera ton plan actuel.</p>` : ''}<button class="principal">Ajouter ce plan</button></form>`),
  'image-ajouter': (v) => choisirImages(v),
  'image-effacer': async (v, e) => { if (!confirmer(e)) return; await images.effacer(v); $('#mes-images').innerHTML = ''; await mesImages(); },
  'croix-rouge': () => croixRouge.ouvrir().catch((e) => { avis((e as Error).message); void chercherCroixRouge(); }),
  'plan-aller': async (v) => { const r = plan.lire().rdv[+v]; if (!r.pos) return; trace.revenir(null); const deja = points.find((p) => distance(p, r.pos!) < 5); const id = deja?.id ?? crypto.randomUUID(); if (!deja) await garderPoint({ id, genre: 'autre', nom: r.texte.slice(0, 40) || `Rendez-vous ${+v + 1}`, ...r.pos, temps: Date.now() }); destination = id; setPref('destination', id); aller('#/bugout'); },
  centrer: async () => { await demarrerGps(); ui?.centrerSurMoi(); majBarre(); },
  'point-ici': () => { if (gps.fix) feuillePoint(gps.fix); else avis('Localise-toi d’abord, ou garde le doigt appuyé sur la carte.'); },
  zones: () => feuilleZones(),
  rapprocher: () => { ui?.rapprocher(); feuilleZones(); },
  fermer: () => { fermer(); if (route()[1] !== 'voir') ui?.poserEpingle(null); },
  'lieu-nommer': (v) => { const [lat, lon] = v.split(',').map(Number); feuillePoint({ lat, lon }); },
  'lieu-garder': async (v, e) => { const [lat, lon] = v.split(',').map(Number), id = crypto.randomUUID(), genre = e.dataset.g as Genre; await garderPoint({ id, genre, nom: e.dataset.n || GENRES[genre], lat, lon, temps: Date.now() }); ui?.poserEpingle(null); marquer(); majBarre(); feuillePoint(points.find((x) => x.id === id)!, id); avis('Gardé sur ta carte.'); },
  'stop-dl': () => dl?.stop.abort(),
  'voir-zone': (v) => { const z = listeZones.find((q) => q.id === v); if (z) { fermer(); ui?.cadrer(z.bbox); } },
  trou: (v) => { comblerTrou(+v); $('#feuille').scrollTop = 0; },
  // Toutes les zones, même si l'une échoue.
  maisons: () => { for (const z of sansMaisons()) void lancerZone(z, 'maisons'); },
  relief: () => { for (const z of listeZones.filter((q) => manqueA(q, 'relief'))) void lancerZone(z, 'relief'); },
  'voir-zones': () => {
    const b = listeZones.map((z) => z.bbox);
    fermer(); ui?.cadrer([Math.min(...b.map((x) => x[0])), Math.min(...b.map((x) => x[1])), Math.max(...b.map((x) => x[2])), Math.max(...b.map((x) => x[3]))]);
  },
  completer: (v) => { const z = listeZones.find((q) => q.id === v); if (z) void lancerZone(z); },
  'effacer-zone': async (v, e) => { if (!confirmer(e)) return; await supprimerZone(v); listeZones = await zones(); poserZones(); feuilleZones(); },
  'effacer-point': async (v, e) => { if (!confirmer(e)) return; await effacerPoint(v); fermer(); marquer(); majBarre(); },
  destination: (v) => { destination = v; setPref('destination', v); fermer(); majBarre(); avis('Destination enregistrée. Elle s’affiche sur l’accueil.'); },
  'envoyer-position': async () => { if (!gps.fix) { await demarrerGps(); avis('Attends que ta position s’affiche, puis réessaie.'); return; } const t = textePosition(gps.fix, gps.fix.precision); if (!bluetooth && navigator.share) { await navigator.share({ text: t }).catch(() => {}); return; } aEnvoyer = t; aller('#/messages'); },
  'annuler-envoi': () => { aEnvoyer = ''; dessiner(true); },
  'inserer-position': async () => { if (!gps.fix) { await demarrerGps(); avis('Attends le signal GPS, puis réessaie.'); return; } const t = $<HTMLTextAreaElement>('#composer textarea'); t.value = (t.value + ' ' + textePosition(gps.fix, gps.fix.precision)).trim(); compterReste(); },
  voir: (v) => aller(`#/carte/voir/${v}`),
  jumeler: () => radio.jumeler(),
  connecter: () => radio.connecter(),
  deconnecter: () => radio.deconnecter(),
  oublier: async (_, e) => { if (confirmer(e)) await radio.oublier(); },
  annoncer: async (v) => { try { await radio.sAnnoncer(v ? gps.fix : null); avis('Annonce envoyée.'); } catch { avis('Annonce pas envoyée. Vérifie la connexion à la radio.'); } },
  renvoyer: (v) => radio.renvoyer(v),
  'arreter-proches': () => proches.arreter(),
  metronome: () => { rythme(); dessiner(true); },
  'materiel-ajouter': (v) => feuilleArticle({ type: typeDe(materiel(v)) }),
  ajout: () => feuilleAjout(),
  'ajout-rayon': (v, e) => { const d = e.closest<HTMLElement>('[data-dans]')?.dataset.dans; if (d) ajout = { dans: d }; feuilleAjout(v); },
  'ajout-retour': (v) => feuilleAjout(v),
  'ajout-type': (v) => choisirType(v),
  'ajout-libre': (v) => choisirType(v, ($<HTMLInputElement>('#cherche-ajout') ?? $<HTMLInputElement>('#cherche'))?.value.trim() || undefined),
  'ajout-aliment': (v) => { feuilleAliment({}, ajout.dans); choisirAliment(+v); },
  'ajout-changer': () => { const f = $<HTMLFormElement>('#article'), a = inventaire.articles.find((x) => x.id === f.dataset.id), d = Object.fromEntries(new FormData(f)) as Record<string, string>; ajout = { dans: f.dataset.dans!, a: { ...a, type: d.type, nom: d.nom.trim() || undefined, qte: lireQuantite(d.qte ?? '') ?? a?.qte, expire: d.expire || undefined, duree: d.expire ? lireDuree(d.duree) : undefined } }; feuilleAjout(); },
  notice: (v) => { const a = inventaire.articles.find((x) => x.id === v); if (a) feuilleNotice(a); },
  'notice-modele': (v) => { $<HTMLInputElement>('#article [name=nom]').value = v; $('#modeles-appareil').innerHTML = ''; },
  'notice-prendre': (v, e) => essayer(e, async () => {
    const a = inventaire.articles.find((x) => x.id === v), ap = a && offreDe(a), n = ap?.notices[+e.dataset.c!]; if (!a || !ap || !n) return;
    if (!navigator.onLine) { setPref('noticesVoulues', [...pref<string[]>('noticesVoulues', []), n.url]); feuilleNotice(a); return; }
    const g = await prendreNotice(ap, n); if (e.isConnected) { fermer(); aller(`#/notice/${g.id}`); } avis(`Guide gardé : ${titreNotice(g)}. Il se lit sans réseau.`);
  }),
  'notice-chercher': (v, e) => essayer(e, async () => { const a = inventaire.articles.find((x) => x.id === v), r = a && (await notices.chercher(a.nom)); if (a && r) await garderNotice(a, r.d, r.url); }),
  'notice-fichier': (v) => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'application/pdf'; maj.occupeJusque = Date.now() + 5 * 60_000;
    i.addEventListener('change', async () => { const a = inventaire.articles.find((x) => x.id === v), x = i.files?.[0]; if (a && x) try { await garderNotice(a, new Uint8Array(await x.arrayBuffer())); } catch (e) { avis((e as Error).message); } });
    i.click();
  },
  'notice-page': (v) => allerPage(+v),
  'notice-grand': (_, e) => { const c = $('#notice'), y = pageVue(), oui = c.classList.toggle('grand'); e.setAttribute('aria-pressed', String(oui)); allerPage(y); },
  'notice-effacer': async (v, e) => { if (!confirmer(e)) return; await notices.retirer(v); history.back(); avis('Guide effacé.'); },
  article: (v, e) => feuilleArticle(inventaire.articles.find((a) => a.id === v) ?? {}, e.dataset.c || undefined),
  sorte: (v, e) => { $<HTMLInputElement>('#article [name=sorte]').value = v; document.querySelectorAll('#sortes button').forEach((b) => b.setAttribute('aria-pressed', String(b === e))); $<HTMLInputElement>('#article [name=qte]').focus(); },
  'argent-voir': () => { argent.visible = !argent.visible; dessiner(true); },
  renouveler: (v) => renouvele(v),
  aliment: (_, e) => feuilleAliment({}, e.dataset.c || undefined),
  'photo-etiquette': () => photoEtiquette(),
  'choisir-aliment': (v) => choisirAliment(+v),
  contenant: (v, e) => { const c = inventaire.contenant(v); feuilleContenant(c?.genre ?? (e.dataset.c as Contenant['genre']), c, e.dataset.dedans ?? c?.dedans); },
  boite: (v) => feuilleBoite(v),
  ranger: (v, e) => { inventaire.ranger(v, e.dataset.c); void rappel.suivre(); fermer(); dessiner(true); avis(`${inventaire.chemin(v)}.`); },
  'boite-neuve': (v, e) => { const id = inventaire.garderContenant({ genre: 'sac', nom: v, dedans: e.dataset.c, verifie: Date.now() }); fermer(); aller('#/inventaire/' + id); },
  'ouvrir-trousse': (v) => { const a = inventaire.articles.find((x) => x.id === v); if (!a) return; const id = inventaire.ouvrirTrousse(a); void rappel.suivre(); fermer(); aller('#/inventaire/' + id); avis('Note maintenant ce qu’elle contient.'); },
  deplacer: (v) => { const a = inventaire.articles.find((x) => x.id === v); if (a) feuilleDeplacer(a); },
  'effacer-contenant': (v, e) => { if (!confirmer(e)) return; inventaire.effacerContenant(v); void rappel.suivre(); fermer(); aller('#/inventaire'); },
  'sac-verifie': async (v) => { const c = inventaire.contenant(v); if (!c) return; inventaire.verifier(v); dessiner(true); await avisRappel('Noté.'); },
  'modele-eau': (v) => choisirEau(+v),
  'genre-traitement': (v) => { $('#mesure').innerHTML = champsMesure({ traitement: undefined, ...(v === 'pastilles' ? {} : { traitement: { genre: v as GenreTraitement, contenu: v === 'filtre' ? 1000 : 1 } }) }, 'traitement').s; totalLitres(); },
  'grosseur-gaz': (v) => remplir('gaz', v),
  conso: (v) => remplir('conso', v),
  combler: (v, e) => feuilleArticle({ type: v }, e.dataset.c || undefined),
  plus: (v) => { inventaire.changer(v, 1); dessiner(true); majFeuilleOu(); },
  moins: (v) => { inventaire.changer(v, -1); dessiner(true); majFeuilleOu(); },
  personnes: (v) => { inventaire.regler({ personnes: Math.min(20, Math.max(1, inventaire.reglages.personnes + +v)) }); dessiner(true); },
  objectif: (v) => { inventaire.regler({ jours: +v }); dessiner(true); },
  ecarter: (v, e) => { const c = inventaire.sacDe(e.dataset.c ?? ''); if (c?.genre === 'sac') inventaire.garderContenant({ ...c, ignores: [...(c.ignores ?? []), v] }, c.id); else inventaire.regler({ ignores: [...inventaire.reglages.ignores, v] }); fermer(); dessiner(true); },
  reprendre: (v, e) => { const c = inventaire.contenant(e.dataset.c ?? ''); if (c) inventaire.garderContenant({ ...c, ignores: c.ignores?.filter((x) => x !== v) }, c.id); else inventaire.regler({ ignores: inventaire.reglages.ignores.filter((x) => x !== v) }); dessiner(true); },
  'effacer-article': (v, e) => { if (!confirmer(e)) return; inventaire.effacer(v); fermer(); dessiner(true); },
  personne: (v) => feuillePersonne(famille.personnes.find((p) => p.id === v)),
  animaux: () => { famille.avecAnimaux(!famille.animaux); dessiner(true); },
  dose: (v, e) => { const d = lesDoses().find((x) => x.id === v); feuilleDose(d?.a ?? e.dataset.c!, d); },
  'dose-reprendre': (v, e) => feuilleDose(e.dataset.c!, undefined, inventaire.articles.find((x) => x.id === v)),
  'dose-prise': (v) => { const d = lesDoses().find((x) => x.id === v); if (d) feuillePrise(d); },
  'jen-ai-pris': (v) => {
    const l = famille.personnes; if (!l.length) { fermer(); aller('#/famille'); avis('Ajoute d’abord qui prend des médicaments. Chaque personne a son propre compte.'); return; }
    feuille(html`<h2>Qui en a pris ?</h2><div class="pile">${l.map((p) => html`<button class="large" data-a="prise-de" data-v="${p.id}" data-c="${v}">${p.nom}</button>`)}</div><p class="note">Chaque personne a son propre compte, gardé dans le coffre chiffré.</p>`);
  },
  'prise-de': (v, e) => { aPrendre = { a: v, de: e.dataset.c!, quand: Date.now() }; fermer(); aller(`#/famille/${v}`); setTimeout(() => { if (coffre.ouvert) suitePrise(); }, 60); },
  'dose-oublier': async (v) => { await garderDoses(lesDoses().map((d) => (d.id === v ? oublier(d) : d))); fermer(); dessiner(true); },
  'dose-effacer': async (v, e) => { if (!confirmer(e)) return; await garderDoses(lesDoses().filter((d) => d.id !== v)); fermer(); dessiner(true); },
  'effacer-personne': async (v, e) => {
    if (!confirmer(e)) return;
    famille.remplacer(famille.personnes.filter((p) => p.id !== v)); fermer();
    if (coffre.ouvert) await coffre.garderBesoins();
    else if (famille.special.liste.length) avis('Ouvre le coffre une fois pour mettre à jour les besoins particuliers.');
    if (route()[1]) aller('#/famille'); else dessiner();
  },
  'coffre-photo': () => choisirPiece(true),
  'coffre-fichier': () => choisirPiece(false),
  'coffre-note': () => feuille(html`<h2>Nouvelle note</h2><form id="piece-note"><label>Titre<input name="nom" required maxlength="60" placeholder="Numéros d’assurance"></label><label>Texte<textarea name="t" rows="6" required></textarea></label><button class="principal">Mettre au coffre</button></form>`),
  'coffre-fermer': () => coffre.fermer(),
  'coffre-sauver': (_, e) => essayer(e, async () => { if (!(await coffre.sauvegarder())) return; setPref('coffreSauve', Date.now()); avis('Copie chiffrée enregistrée. Garde-la ailleurs que sur ce téléphone.'); dessiner(true); }),
  'effacer-piece': async (v, e) => { if (!confirmer(e)) return; await coffre.effacer(v); aller('#/coffre'); },
  meteo: () => majMeteo(true),
  maj: () => maj.installer(),
  'chercher-maj': async () => { avis('Recherche…'); avis(await maj.demander()); if (maj.version?.offerte) $('#vue').scrollTop = 0; },
  'prendre-livre': async (v, e) => { e.setAttribute('disabled', ''); e.textContent = 'Recherche…'; try { await livres.telecharger(CATALOGUE.find((o) => o.id === v)!); } catch (x) { avis((x as Error).message); dessiner(true); } },
  'ouvrir-livre': (v, e) => livres.ouvrir(v, e.dataset.c).catch((x) => avis((x as Error).message)),
  'retirer-livre': async (v, e) => { if (confirmer(e)) await livres.retirer(v); },
  'ajouter-livre': async () => { try { if (await livres.ajouter()) avis('Livre ajouté.'); } catch (x) { avis((x as Error).message); } },
};
/** Premier toucher : demande de confirmer sur le bouton même. */
function confirmer(e: HTMLElement): boolean {
  if (e.dataset.sur) { delete e.dataset.sur; return true; }
  const avant = e.textContent!; e.dataset.sur = '1'; e.textContent = 'Toucher encore pour confirmer';
  setTimeout(() => { delete e.dataset.sur; e.textContent = avant; }, 4000);
  return false;
}

brancherGlisser();
document.addEventListener('click', (ev) => {
  const e = (ev.target as Element).closest<HTMLElement>('[data-a]');
  if (e && !(e instanceof HTMLInputElement)) void ACTIONS[e.dataset.a!]?.(e.dataset.v ?? '', e);
});
// Un lien de la feuille vers la page déjà ouverte ne change pas l'adresse : il faut fermer soi-même.
// Toucher à côté ferme : la roue, puis la feuille d'urgence. Un toucher raté entre deux bulles ne ferme rien.
$('#roue').addEventListener('click', (ev) => {
  if ((ev.target as Element).closest('a, button')) return;
  const l = [...document.querySelectorAll('.pastille-roue')].map((x) => x.getBoundingClientRect()), m = $('.moyeu').getBoundingClientRect();
  const x = m.x + m.width / 2, y = m.y + m.height / 2, rayon = Math.max(...l.map((b) => Math.max(y - b.top, b.bottom - y)));
  if (Math.hypot(ev.clientX - x, ev.clientY - y) > rayon) fermerRoue();
});
document.addEventListener('click', (ev) => {
  const f = $('#feuille');
  if (f.hidden || !f.querySelector('.bulles-urgence') || f.contains(ev.target as Node)) return;
  ev.preventDefault(); ev.stopPropagation(); fermer();
}, true);
document.addEventListener('click', (ev) => { const l = (ev.target as Element).closest<HTMLAnchorElement>('#feuille a[href^="#"], #nav a, #tete a'); if (l && l.getAttribute('href') === location.hash) fermer(); });
// Garde les listes comme la personne les a laissées, même quand la page se redessine.
document.addEventListener('click', (ev) => { const d = (ev.target as Element).closest('summary')?.parentElement as HTMLDetailsElement | undefined; if (d?.dataset.phase) phasesTouchees.set(d.dataset.phase, !d.open); });
document.addEventListener('change', (ev) => { const e = ev.target as HTMLElement;
  if (e.matches('#contenant [name=dedans]')) { const g = (e as HTMLSelectElement).selectedOptions[0]?.dataset.genre; $('#contenant [data-sans=sac]').hidden = g === 'sac'; $('#contenant [data-sans=tout]').hidden = !!g; }
  if (e.dataset.a === 'coche' || e.dataset.a === 'animaux') void ACTIONS[e.dataset.a](e.dataset.v ?? '', e); });
document.addEventListener('input', (ev) => {
  const e = ev.target as HTMLInputElement;
  saisieOutils(e);
  if (e.form && ['article', 'aliment', 'renouveler'].includes(e.form.id) && lierExpire(e)) return;
  if (e.name === 'nom' && e.form?.id === 'article' && $('#modeles-appareil')) $('#modeles-appareil').innerHTML = pucesAppareil(e.value, (e.form.elements.namedItem('type') as HTMLInputElement).value).s;
  if (e.name.startsWith('brule-')) for (const x of e.form!.querySelectorAll<HTMLElement>('#brule input')) x.dataset.touche = '1';
  // Le modèle dit ce qu'il brûle, tant que rien n'est coché à la main.
  if (e.name === 'nom' && $('#brule') && !$('#brule [data-touche]')) { const l = carburantsDe(e.value) ?? []; for (const [c] of CARBURANTS) $<HTMLInputElement>(`#brule [name=brule-${c}]`).checked = l.includes(c); }
  if (e.name === 'case') { choisirCase(e); return; }
  if (e.name === 'emporte') { e.dataset.touche = '1'; proposerFixe(0); return; }
  if (e.id === 'cherche-ajout') { $('#rayons').innerHTML = trouverAjout(e.value, ajout.dans, bilanDe(ajout.dans), !!ajout.a).s; return; }
  if (e.id === 'cherche') { cherche = e.value; $('#trouvailles').innerHTML = trouvailles().s; }
  else if (e.id === 'q') { recherche = e.value; $('#resultats').innerHTML = resultats().s; chercherDansLivres(); }
  else if (e.closest('#article')) totalLitres();
  else if (e.closest('#aliment')) { if (e.name === 'nom') proposer(); totalAliment(); }
  else if (e.closest('#composer')) compterReste();
});
document.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const f = ev.target as HTMLFormElement, d = Object.fromEntries(new FormData(f)) as Record<string, string>;
  const [, onglet, fil] = route();
  if (f.id === 'journal') noterJournal(f);
  else if (f.id === 'fiche') { setPref('fiche', d); avis('Fiche enregistrée sur ce téléphone.'); }
  else if (f.id === 'article') {
    const qte = lireNombre(d), mesure = mesureDe(d.type);
    if (qte === null) { avis('Écris une quantité en chiffres, par exemple 6 ou 1,5.'); return; }
    if (mesure.sortes && !d.sorte) { avis('Choisis d’abord le format, comme AA.'); return; }
    const v = enVolume(d.type) ? lireVolume(d) : null, emporte = lireEmporte(d, qte);
    if (enVolume(d.type) && !v) { avis('Écris le volume de chaque contenant, par exemple 18,9.'); return; }
    const particulier = lireParticulier(d); if (!particulier) { avis('Il manque un chiffre plus grand que zéro.'); return; }
    if (emporte === null) { avis('Écris combien tu peux en emporter.'); return; }
    const posologie = aPosologie(d.type) ? lirePosologie(d, lireQuantite) : undefined; if (typeof posologie === 'string') { avis(posologie); return; }
    const avant = inventaire.articles.find((a) => a.id === f.dataset.id);
    if (d.emporte === undefined && avant?.type === d.type) d.emporteAvant = '1';
    inventaire.enregistrer({ ...particulier, ...(posologie ? { posologie } : {}), ...(v ? { volume: v, format: enLitres(v) } : {}), eau: d.type === 'eau' && d.eau !== 'boire' ? (d.eau as UsageEau) : undefined, emporte: d.emporteAvant ? avant!.emporte : emporte, ...lireDepart(d, f), type: d.type, nom: d.nom.trim() || inventaire.essentiel(d.type)?.nom || 'Sans nom', qte, expire: d.expire || undefined, duree: d.expire ? lireDuree(d.duree) : undefined, dans: avant ? avant.dans : d.dans ?? f.dataset.dans }, f.dataset.id);
    if (mesure.montant) argent.visible = true; // Tout juste écrit : le cacher aussitôt n'aiderait personne.
    fermer(); dessiner(true); void permettreRappels(d);
    if ((ev as SubmitEvent).submitter?.getAttribute('name') === 'suite') feuilleArticle({}, d.dans ?? f.dataset.dans);
    else if (aNotice(d.type) && d.nom.trim() !== avant?.nom && (appareilDe({ type: d.type, nom: d.nom }) || (A_NOTICE.has(d.type) && /\d/.test(d.nom)))) {
      const n = avant ? inventaire.articles.find((a) => a.id === avant.id) : inventaire.articles.at(-1); if (n && !notices.de(n, offreDe(n)).length) feuilleNotice(n);
    }
  }
  else if (f.id === 'notice-page') allerPage(Math.round(lireQuantite(d.n) ?? 0));
  else if (f.id === 'renouveler') {
    const a = inventaire.articles.find((x) => x.id === f.dataset.id), n = lireDuree(d.duree);
    if (!d.expire) { avis('Écris la nouvelle date, ou le nombre de jours.'); return; }
    if (n) renouvele(f.dataset.id!, n);
    else if (a) { const { id, ...x } = { ...a, expire: d.expire, duree: undefined }; inventaire.enregistrer(x, id); fermer(); dessiner(true); avis(`${a.nom} : bon jusqu’au ${jourLong(d.expire)}.`); void permettreRappels(d); }
  }
  else if (f.id === 'vehicule') saisieVehicule(f);
  else if (f.id === 'aliment') {
    const e = lireEtiquette(), qte = lireQuantite(d.qte);
    if (!e || qte === null) { avis('Écris les calories et le nombre en chiffres, par exemple 220 ou 1,5.'); return; }
    if ((e.pour && !e.poids && !f.dataset.sur)) { f.dataset.sur = '1'; champ('poids').focus(); avis('Écris le contenu de l’emballage, sinon je compte une seule portion. Enregistre encore pour laisser comme ça.'); return; }
    const emporte = lireEmporte(d, qte); if (emporte === null) { avis('Écris combien d’emballages tu peux emporter.'); return; }
    const avant = inventaire.articles.find((a) => a.id === f.dataset.id);
    inventaire.enregistrer({ type: d.type ?? (avant?.type || 'nourriture'), nom: d.nom.trim(), qte, kcal: kcalEmballage(e), etiquette: e, cuire: !!d.cuire || undefined, gel: !!d.gel || undefined, emporte, ...lireDepart(d, f), expire: d.expire || undefined, duree: d.expire ? lireDuree(d.duree) : undefined, dans: avant ? avant.dans : d.dans ?? f.dataset.dans }, f.dataset.id);
    fermer(); dessiner(true); void permettreRappels(d);
    if ((ev as SubmitEvent).submitter?.getAttribute('name') === 'suite') feuilleArticle({}, d.dans ?? f.dataset.dans);
  }
  else if (f.id === 'deplacer') {
    const qte = lireQuantite(d.qte);
    if (!qte) { avis('Écris une quantité en chiffres, par exemple 6 ou 1,5.'); return; }
    inventaire.deplacer(f.dataset.id!, d.vers, qte); fermer(); dessiner(true); avis(`Déplacé : ${inventaire.chemin(d.vers)}.`);
  }
  else if (f.id === 'contenant') {
    const genre = f.dataset.genre as Contenant['genre'], avant = inventaire.contenant(f.dataset.id ?? ''), x = points.find((p) => p.id === d.p);
    // Rangé dans un autre, il en suit l'endroit; dans un sac, il en suit aussi la personne.
    const boite = inventaire.contenant(d.dedans ?? ''); if (boite) { d.p = ''; d.loin = ''; if (boite.genre === 'sac') d.a = ''; }
    const pos = d.p === 'meme' ? avant?.pos : d.p === 'ici' && gps.fix ? { lat: gps.fix.lat, lon: gps.fix.lon } : x ? { lat: x.lat, lon: x.lon } : undefined;
    const id = inventaire.garderContenant({ genre, nom: d.nom.trim(), a: d.a || undefined, dedans: boite?.id, ou: d.ou.trim() || undefined, pos, loin: !!d.loin || undefined, ignores: avant?.ignores, verifie: avant?.verifie ?? Date.now() }, avant?.id);
    fermer(); if (avant) dessiner(true); else aller('#/inventaire/' + id);
    if (genre === 'sac' && !avant && boite?.genre !== 'sac') await avisRappel('Sac ajouté.'); else void rappel.suivre();
  }
  else if (f.id === 'personne') {
    const age = lireQuantite(d.age);
    if (age === null || age > 120) { avis('Écris l’âge en chiffres. Mets 0 pour un bébé de moins de 1 an.'); return; }
    famille.enregistrer(d.nom.trim(), Math.floor(age), f.dataset.id);
    if (coffre.ouvert && Object.keys(coffre.besoins.fiches).length) await coffre.garderBesoins();
    fermer(); dessiner(true);
  }
  else if (f.id === 'besoins') await essayer(f, async () => {
    coffre.besoins.fiches[f.dataset.id!] = { choix: new FormData(f).getAll('choix').map(String), medicaments: d.medicaments.trim(), notes: d.notes.trim() };
    await coffre.garderBesoins(); avis('Enregistré. L’inventaire est à jour.'); aller('#/famille');
  });
  else if (f.id === 'dose') await essayer(f, async () => {
    const l = lesDoses(), avant = l.find((x) => x.id === f.dataset.id), tete = { id: avant?.id ?? crypto.randomUUID(), a: f.dataset.pour!, nom: d.nom.trim(), prises: avant?.prises ?? [] };
    let n: Dose;
    if (avant && !avant.poso) {
      const heures = lireQuantite(d.heures), max = lireQuantite(d.max);
      if (!heures || heures > 720) throw new Error('Écris les heures entre deux prises, par exemple 6.');
      if (!max || max > 48) throw new Error('Écris le nombre de prises au plus en 24 heures, comme sur l’étiquette.');
      n = { ...tete, dose: d.dose.trim(), heures, max: Math.floor(max) || 1 };
    } else {
      const p = lirePosologie(d, lireQuantite); if (typeof p === 'string') throw new Error(p);
      if (!p || !(p.suite || p.debut)) throw new Error('Écris combien en prendre à chaque fois, comme sur l’étiquette.');
      if (!p.heures && !p.max) throw new Error('Écris les heures entre deux prises ou le maximum en 24 heures, comme sur l’étiquette.');
      n = { ...tete, dose: direPrise(p), heures: p.heures ?? 0, max: 0, poso: p, q: avant?.q ?? [] };
    }
    await garderDoses(avant ? l.map((x) => (x === avant ? n : x)) : [...l, n]); fermer(); dessiner(true); if (f.dataset.suite) feuillePrise(n);
  });
  else if (f.id === 'dose-prise') await essayer(f, async () => {
    const [h, m] = d.h.split(':').map(Number), t = new Date(), x = lesDoses().find((y) => y.id === f.dataset.id); if (!x) return; t.setHours(h, m, 0, 0);
    // Une heure plus tard que maintenant, c'était hier.
    if (t.getTime() > Date.now() + 60_000) t.setDate(t.getDate() - 1);
    const n = x.poso ? lireQuantite(d.n) : 0; if (x.poso && !n) throw new Error('Écris combien en chiffres, par exemple 1.');
    if (!f.dataset.force && depasse(x, n!, t.getTime())) { feuillePrise(x, { h: d.h, n: n! }); return; }
    const y = prendre(x, t.getTime(), n!), max = y.poso?.max;
    await garderDoses(lesDoses().map((z) => (z.id === y.id ? y : z))); fermer(); dessiner(true);
    if (max && total24(y) > max) { feuille(html`<h2>Maximum dépassé</h2><p class="alerte"><b>${dire24(y)}.</b> N’en prends plus. Appelle le centre antipoison maintenant, même sans malaise.</p>${appels()}`); return; }
    const suite = prochaine(y), oui = suite && rappel.disponible && (await rappel.permettre());
    avis(`Noté à ${aHeure(t.getTime())}.${suite ? ` Prochaine dose permise : ${aHeure(suite.quand)}.` : ''}${oui ? ' Un avis te le dira, à quelques minutes près.' : ''}`);
  });
  else if (f.id === 'intention') await saisieIntention(f);
  else if (f.id === 'danger') await saisieDanger(f);
  else if (f.id === 'appel') await saisieAppel(f);
  else if (f.id === 'partir' || f.id === 'sos') await saisieAlerte(f);
  else if (f.id === 'silence') await saisieSilence(f);
  else if (f.id === 'signal' || f.id === 'signal-essai') await saisieSignal(f);
  else if (f.id === 'rejoindre') await saisieRejoindre(f);
  else if (f.id === 'position-auto') {
    const a = new FormData(f).getAll('a').map((cle) => { const c = radio.contacts.find((x) => x.cle === cle)!; return { cle: c.cle, nom: c.nom }; });
    if (!a.length || a.length > MAX_GENS) { avis(a.length ? `Choisis ${MAX_GENS} personnes au plus : le réseau radio est lent et partagé.` : 'Choisis au moins une personne.'); return; }
    if (d.quoi !== 'position' && !position.etat) { avis('Choisis d’abord comment tu vas, en haut.'); $('#vue').scrollTop = 0; return; }
    await essayer(f, async () => {
      if (!surWeb && d.quoi !== 'etat' && (await Geolocation.requestPermissions({ permissions: ['location'] })).location !== 'granted') throw new Error('Il faut la position exacte. Change-la dans les réglages Android de l’app.');
      await rappel.permettre();
      void position.demarrer({ a, quoi: d.quoi as Quoi, heures: +d.heures, fin: +d.jours ? Date.now() + +d.jours * 864e5 : 0 }).catch((e) => { void position.arreter(); avis((e as Error).message); });
      dessiner();
    });
  }
  else if (f.id === 'partage-envoi') await essayer(f, async () => {
    const choix = { nom: d.nom.trim(), foyer: !!d.foyer, sante: !!d.sante, argent: !!d.argent, zones: listeZones };
    if (((ev as SubmitEvent).submitter as HTMLButtonElement | null)?.value !== 'loin') { defile = { l: decouper(await partage.preparerQr(choix)).map(carres), i: 0, foyer: choix.foyer }; garderAllume(true); dessiner(); return; }
    const r = await partage.preparer(choix);
    fichierPret = r.texte; codeMontre = { code: r.code, foyer: !!d.foyer }; dessiner();
    if (r.texte.length > MAX_MESSAGE) await partagerFichier(NOM_FICHIER, r.texte); else await envoyerTexte(enMessage(r.texte), 'Message copié. Colle-le dans Messenger.');
  });
  else if (f.id === 'partage-recu') await essayer(f, async () => {
    recu = await partage.lire(arrive!, d.code); arrive = null; dessiner();
  });
  else if (f.id === 'partage-fichier') await essayer(f, async () => {
    const x = new FormData(f).get('f') as File;
    if (x.size > 20e6) throw new Error('Ce fichier est trop gros pour être un partage de Survie.');
    await ouvrirPartage(await x.text());
  });
  else if (f.id === 'partage-colle') await essayer(f, async () => { await ouvrirPartage(d.t); fermer(); });
  else if (f.id === 'coffre-creer') await essayer(f, async () => { nouvellePhrase(d); await coffre.creer(d.phrase); dessiner(); });
  else if (f.id === 'coffre-ouvrir') await essayer(f, async () => { await coffre.ouvrir(d.phrase); dessiner(); suitePrise(); });
  else if (f.id === 'coffre-changer') await essayer(f, async () => { nouvellePhrase(d); await coffre.changer(d.ancienne, d.phrase); f.reset(); avis('Phrase changée. Fais une nouvelle copie chiffrée.'); });
  else if (f.id === 'coffre-restaurer') await essayer(f, async () => { const n = await coffre.restaurer(new FormData(f).get('f') as File, d.phrase); dessiner(); avis(`${n} ${n > 1 ? 'documents restaurés' : 'document restauré'}.`); });
  else if (f.id === 'piece-note') await essayer(f, async () => { await coffre.garder(d.nom.trim(), 'text/plain', new TextEncoder().encode(d.t)); fermer(); dessiner(); });
  else if (f.id === 'piece-nom') await essayer(f, async () => { if (!aGarder) return; await coffre.ajouterFichier(d.nom.trim(), aGarder); aGarder = null; fermer(); dessiner(); avis('Rangé dans le coffre.'); });
  else if (f.id === 'trajet-garder') await essayer(f, async () => { await trace.garder(d.nom.trim()); avis('Trajet gardé.'); dessiner(true); });
  else if (f.id === 'plan') {
    const p = plan.lire();
    plan.garder({ ...p, rdv: [0, 1, 2].map((i) => { const q = points.find((x) => x.id === d['p' + i]); return { texte: d['r' + i].trim() || (q?.nom ?? ''), ...(q ? { pos: { lat: q.lat, lon: q.lon } } : d['p' + i] === 'meme' && p.rdv[i].pos ? { pos: p.rdv[i].pos } : {}) }; }) as Plan['rdv'], hors: d.hors.trim(), horsTel: d.horsTel.trim(), contacts: d.contacts.trim(), enfants: d.enfants.trim(), consigne: d.consigne.trim(), radioCanal: d.radioCanal.trim(), radioHeures: ecrireHeures(lireHeures(d.radioHeures)) });
    avis('Plan enregistré. Envoie-le aussi aux autres.'); if (route()[1]) aller('#/plan'); else dessiner();
  }
  else if (f.id === 'plan-recu') await essayer(f, async () => { plan.garder(plan.relire(d.t)); fermer(); dessiner(); avis('Plan ajouté.'); });
  else if (f.id === 'zone') await lancerZone({ id: crypto.randomUUID(), nom: d.nom.trim(), bbox: ui!.visible() });
  else if (f.id === 'demarrer-proches') { await proches.demarrer(d.nom.trim()); dessiner(true); }
  else if (f.id === 'point') {
    const genre = d.genre as Genre, id = f.dataset.id || crypto.randomUUID();
    await garderPoint({ id, genre, nom: d.nom.trim() || GENRES[genre], lat: +f.dataset.lat!, lon: +f.dataset.lon!, temps: Date.now() });
    ui?.poserEpingle(null); fermer(); marquer(); majBarre();
  } else if (f.id === 'composer') {
    const t = d.t.trim();
    if (!t || (onglet === 'loin' && octets(t) > radio.limite(fil))) return;
    f.reset(); aEnvoyer = ''; compterReste();
    if (onglet === 'loin') await radio.envoyer(fil, t);
    else await proches.envoyer(t, fil === 'tous' ? undefined : fil).catch((e) => { avis(`Pas envoyé. ${(e as Error).message}`); $<HTMLTextAreaElement>('#composer textarea').value = t; });
  }
});
window.addEventListener('hashchange', () => { finQr(); if (route()[0] !== 'bugout' && route()[0] !== 'mission') quitterOutils(); if (route()[1] !== 'recevoir') { recu = null; arrive = null; } if (route()[1] !== 'envoyer') { codeMontre = null; fichierPret = ''; } if (metronome && route()[0] !== 'guide') rythme(); dessiner(); });
for (const n of ['pointerdown', 'keydown', 'scroll']) document.addEventListener(n, () => coffre.activite(), { capture: true, passive: true });
document.addEventListener('click', (e) => { if ((e.target as Element).closest('[data-choix]')) coffre.vaChoisir(); }, true);
document.addEventListener('visibilitychange', () => { if (document.hidden && viseur) { finQr(); dessiner(); } });
document.addEventListener('visibilitychange', () => coffre.cache(document.hidden));
document.addEventListener('visibilitychange', () => { if (document.hidden && argent.visible) { argent.visible = false; dessiner(); } });
// Après une demi-heure, la situation a pu changer : on redemande, sauf pendant un trajet.
let cacheDepuis = 0;
document.addEventListener('visibilitychange', () => { if (document.hidden) cacheDepuis = Date.now(); else if (cacheDepuis && Date.now() - cacheDepuis > 18e5 && surAccueil() && !trace.actif && !trace.retour && !sortie) aller('#/'); });
// Jamais pendant une panne en cours ni quand une radio est branchée.
document.addEventListener('visibilitychange', () => { if (document.hidden && !guidageActif() && !debutPanne && radio.statut !== 'connecte' && !proches.etat.actif && !dl && !trace.actif && !position.reglage && !garde.tient('sos') && !garde.tient('plan') && !garde.tient('relais') && !defile && !viseur && !codeMontre && route()[0] !== 'proches') maj.quitter(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (surAccueil()) void releverGps(); void trace.relire(); void maj.verifier(); void majMeteo(false); void livres.rafraichir(); void radio.connecter(); void position.verifier(); if (radio.statut === 'connecte') void radio.recevoir(); if (surAccueil()) dessiner(true); } });
void App.addListener('backButton', () => { if (!$('#feuille').hidden) fermer(); else if (roueOuverte()) fermerRoue(); else if (surAccueil()) aller('#/'); else if (route()[0]) history.back(); else void App.minimizeApp(); });

let tGps = 0;
brancherJournal({ redessiner: () => dessiner(true), avis });
brancherDepart({ redessiner: () => dessiner(true), aller, modeBugout: () => { mode = 'bugout'; setPref('mode', mode); }, ouEst, feuille, fermer, info: infoChose, detail: detailChose });
brancherIntentions({ radio, avis, aller, feuille, confirmer, itineraire: boutonItineraire, enRoute: (v) => (sortie?.cle === v.cle ? html`<a class="bouton principal large" href="#/mission">Reprendre la mission</a>` : !v.rentre && (v.moi || v.reponse?.quand) && v.debut - Date.now() < 864e5 ? html`<button class="large" data-a="mission-debut" data-v="${v.cle}">${ico('fleche')}Je pars maintenant</button>` : html``) });
brancherMission({ radio, avis, aller, feuille, fermer, confirmer, redessiner: () => { if (route()[0] === 'carte') marquer(); else dessiner(true); }, tete: teteIci, tuiles: themes });
radio.surDanger = surDanger;
brancherAppel({ radio, avis, aller, fermer, confirmer, dessiner: () => dessiner(true), redessiner: rafraichir, montrer: () => { surQuestion(); majQuestions(); }, dire: (e) => { if (position.etat?.e !== e || !position.actif()) void position.dire(e); }, ilYA, heure });
radio.surAppel = surAppel; radio.surAlerte = surAlerte;
brancherAlerte({ radio, avis, aller, feuille, fermer, confirmer, dessiner: () => dessiner(true), redessiner: rafraichir, montrer: () => { surQuestion(); majQuestions(); }, itineraire: boutonItineraire, relever: releverPosition, ilYA, heure });
radio.surTexte = (m) => void surTexte(m);
radio.surIntention = surIntention;
brancherRoutes({ avis, aller, feuille, fermer, confirmer, dangers: () => [...points.filter((p) => p.genre === 'danger').map((p) => ({ nom: p.nom, pos: p })), ...recus().map((d) => ({ nom: d.quoi, pos: d.pos }))], couvert: (p) => couvre(listeZones, p) });
brancherVehicules({ avis, feuille, fermer, confirmer, redessiner: () => dessiner(true), froid: () => cetteSaison() === 'froid', ilYA });
brancherOutils({ redessiner: () => dessiner(true), avis, dest, aller });
surGps(() => { if (Date.now() - tGps < 500) return; tGps = Date.now(); if (route()[0] === 'outils') { if (gps.fix && document.querySelector('[data-a="outils-gps"]')) dessiner(true); else majOutils(); return; } if (route()[0] === 'carte') majBarre(); else if (surAccueil()) majIci(); });
setInterval(() => { if (route()[0] === 'panne' && debutPanne && !document.hidden) { const s = $('.chrono'); if (s) s.outerHTML = tetePanne().s; } }, 30000);
radio.surChangement(rafraichir);
radio.surChangement(() => accorderAlertes());
radio.surEtat = (nom, e) => { avis(`${nom} : ${nomEtat(e)}`); void signaux.aviser(Date.now() - 1000, `${nom} : ${nomEtat(e)}`, 'Reçu par MeshCore. Ouvre Mes proches.', 100 + [...nom].reduce((s, c) => (s * 31 + c.codePointAt(0)!) % 9000, 0)); };
position.surChangement = () => { if (route()[0] === 'proches' && !document.querySelector('#vue form')) dessiner(true); };
proches.abonnes.add(rafraichir);
horsLigne.surChangement = () => { if (!route()[0] || surAccueil() || route()[0] === 'listes') dessiner(true); };
trace.surChangement = () => { if (route()[0] === 'carte') { if (route()[1] !== 'trajet') ui?.poserChemin(cheminVisible()); } else if (surAccueil()) majIci(); else if (route()[0] === 'trajet' && !document.activeElement?.closest('form') && !document.querySelector('[data-sur]')) dessiner(true); };
maj.surNouvelle = (v) => avis(`Survie est à jour : version ${v}.`);
maj.menager = () => !!debutPanne;
maj.surChangement = () => { const b = $('#maj'); if (b) b.innerHTML = blocMaj().s; };
livres.abonnes.add(() => { if (route()[0] === 'livres' && !document.querySelector('[data-sur]')) dessiner(true); });

dessiner();
void (async () => {
  await Promise.all([trace.charger(), coffre.charger(), chargerPoints(), radio.charger(), zones().then((z) => { listeZones = z; })]);
  if (route()[0] !== 'carte') dessiner(true); else marquer();
  partage.suivre();
  surTexteRecu((t) => { if (!estPartage(t)) { avis('Ce n’est pas un partage de Survie.'); return; } aller('#/proches/recevoir'); setTimeout(() => void ouvrirPartage(t).catch((e) => avis((e as Error).message)), 100); });
  void radio.connecter();
  void position.init();
  void demarrerAlertes();
  void horsLigne.preparer();
  rappel.demarrer((page) => aller(page));
  if (!route()[0] || surAccueil()) void releverGps();
  void maj.verifier();
  void majMeteo(false);
  void livres.rafraichir();
  // Les zones gardées avant la 0.38 reçoivent leurs maisons toutes seules, en Wi-Fi seulement.
  setTimeout(() => void (async () => { if ((navigator as { connection?: { type?: string } }).connection?.type !== 'wifi') return; for (const z of sansMaisons()) if (!await lancerZone(z, 'maisons', true)) break; })(), 8000);
  void proches.init().catch((e) => { proches.erreur = (e as Error).message; });
})();
