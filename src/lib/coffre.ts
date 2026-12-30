import { Capacitor, registerPlugin } from '@capacitor/core';
import { changerPhrase, creer, deverrouiller, fermerPiece, ligneFin, lignePiece, ligneSerrure, lireContenu, lireFiche, lireSauvegarde, type Fiche, type Piece, type Serrure } from './coffre-chiffre';
import { famille, type Besoins } from './famille';
import { maj } from './maj';
import { pref } from './prefs';
import { cles, ecrire, effacer, lire } from './db';
import { iphone } from './web';

interface PluginCoffre {
  /** Empêche les captures d'écran et masque l'app dans les applications récentes. */
  secret(o: { actif: boolean }): Promise<void>;
  /** Efface les photos temporaires que l'appareil photo laisse en clair. */
  nettoyer(): Promise<void>;
  debut(o: { nom: string }): Promise<{ ok: boolean }>;
  suite(o: { t: string }): Promise<void>;
  fin(o: { garder: boolean }): Promise<void>;
}
const natif = registerPlugin<PluginCoffre>('Coffre');
const surCell = Capacitor.isNativePlatform();

const MAX = 25 * 1048576, COTE = 3000, REPOS = 3 * 60_000, ABSENCE = 60_000, CHOIX = 5 * 60_000;
/** Fiche chiffrée des besoins de la famille : une pièce comme les autres, mais jamais dans la liste. */
const BESOINS = 'besoins-famille';
export type Document = Fiche & { id: string };
let cle: CryptoKey | null = null, repos: ReturnType<typeof setTimeout> | undefined, partiA = 0, choixJusque = 0;

export const coffre = {
  existe: false,
  documents: [] as Document[],
  besoins: { personnes: [], fiches: {} } as Besoins,
  surFermeture: () => {},
  /** Après chaque changement des besoins ou du carnet, et à l'ouverture. */
  surBesoins: () => {},
  get ouvert() { return cle !== null; },

  async charger() { this.existe = !!(await lire<Serrure>('coffre', '_serrure')); void this.nettoyer(); },
  async creer(phrase: string) { const n = await creer(phrase); await ecrire('coffre', n.serrure); this.existe = true; this.documents = []; cle = n.cle; this.activite(); },
  async ouvrir(phrase: string) {
    const k = await deverrouiller(phrase, (await lire<Serrure>('coffre', '_serrure'))!);
    const l: Document[] = [];
    for (const id of await cles('coffre')) if (id !== '_serrure' && id !== BESOINS) l.push({ ...(await lireFiche(k, (await lire<Piece>('coffre', id as string))!)), id: id as string });
    cle = k; await this.lireBesoins(); this.documents = l.sort((a, b) => a.nom.localeCompare(b.nom, 'fr')); this.activite();
  },
  fermer() { if (!cle) return; cle = null; this.documents = []; this.besoins = { personnes: [], fiches: {} }; clearTimeout(repos); this.surFermeture(); },
  async changer(ancienne: string, nouvelle: string) { await ecrire('coffre', await changerPhrase(ancienne, nouvelle, (await lire<Serrure>('coffre', '_serrure'))!)); },

  /** Le coffre se referme après 3 minutes sans toucher l'écran. */
  activite() { if (!cle) return; clearTimeout(repos); repos = setTimeout(() => this.fermer(), REPOS); },
  /** L'appareil photo et le choix d'un fichier passent par une autre app : on laisse plus de temps. */
  vaChoisir() { choixJusque = maj.occupeJusque = Date.now() + CHOIX; clearTimeout(repos); repos = setTimeout(() => this.fermer(), CHOIX); },
  cache(oui: boolean) {
    if (oui) { partiA = Date.now(); return; }
    if (partiA && Date.now() - partiA > ABSENCE && Date.now() > choixJusque) this.fermer();
    partiA = 0;
  },

  async lireBesoins() {
    const p = await lire<Piece>('coffre', BESOINS);
    this.besoins = p ? JSON.parse(new TextDecoder().decode(await lireContenu(cle!, p))) : { personnes: [], fiches: {} };
    // Une fusion avec un autre téléphone a pu changer l'identifiant d'une personne.
    for (const [vieux, neuf] of Object.entries(pref<Record<string, string>>('personnesAlias', {}))) {
      for (const d of this.besoins.doses ?? []) if (d.a === vieux) d.a = neuf;
      const f = this.besoins.fiches[vieux]; if (!f) continue;
      this.besoins.fiches[neuf] ??= f; delete this.besoins.fiches[vieux];
      this.besoins.personnes = this.besoins.personnes.map((x) => (x.id === vieux ? { ...x, id: neuf } : x));
    }
    // Téléphone neuf : la copie redonne aussi la liste de la famille.
    if (!famille.personnes.length && this.besoins.personnes.length) famille.remplacer(this.besoins.personnes);
    if (p) await this.garderBesoins();
  },
  /** Enregistre les besoins chiffrés, et n'en laisse sortir qu'un résumé sans nom pour l'inventaire. */
  async garderBesoins() {
    if (!cle) throw new Error('Le coffre s’est refermé. Ouvre-le et recommence.');
    const la = new Set(famille.personnes.map((p) => p.id));
    this.besoins = { personnes: famille.personnes, fiches: Object.fromEntries(Object.entries(this.besoins.fiches).filter(([id]) => la.has(id))), doses: (this.besoins.doses ?? []).filter((d) => la.has(d.a)) };
    const d = new TextEncoder().encode(JSON.stringify(this.besoins));
    await ecrire('coffre', await fermerPiece(cle, BESOINS, { nom: 'Besoins de la famille', type: 'application/json', taille: d.length, temps: Date.now() }, d));
    famille.retenir(this.besoins); this.surBesoins();
  },
  async garder(nom: string, type: string, d: Uint8Array) {
    if (!cle) throw new Error('Le coffre s’est refermé. Ouvre-le et recommence.');
    const f: Fiche = { nom, type, taille: d.length, temps: Date.now() }, id = crypto.randomUUID();
    await ecrire('coffre', await fermerPiece(cle, id, f, d));
    this.documents = [...this.documents, { ...f, id }].sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
    void navigator.storage?.persist?.();
  },
  async ajouterFichier(nom: string, f: File) {
    try {
      if (f.type === 'application/pdf') {
        if (f.size > MAX) throw new Error('Ce PDF dépasse 25 Mo.');
        await this.garder(nom, f.type, new Uint8Array(await f.arrayBuffer()));
      } else await this.garder(nom, 'image/jpeg', await reduire(f));
    } finally { choixJusque = 0; await this.nettoyer(); this.activite(); }
  },
  async contenu(id: string) { const p = await lire<Piece>('coffre', id); if (!cle || !p) throw new Error('Document introuvable.'); return lireContenu(cle, p); },
  async effacer(id: string) { await effacer('coffre', [id]); this.documents = this.documents.filter((d) => d.id !== id); },

  /** Écrit une copie chiffrée du coffre là où la personne le choisit. Faux si elle annule. */
  async sauvegarder(): Promise<boolean> {
    const s = (await lire<Serrure>('coffre', '_serrure'))!, ids = (await cles('coffre')).filter((i) => i !== '_serrure') as string[];
    const nom = `survie-${new Date().toLocaleDateString('fr-CA')}.coffre`, morceaux: string[] = [];
    if (surCell) { this.vaChoisir(); if (!(await natif.debut({ nom })).ok) { choixJusque = 0; return false; } }
    const ajouter = async (t: string) => { if (!surCell) { morceaux.push(t); return; } for (let i = 0; i < t.length; i += 1 << 20) await natif.suite({ t: t.slice(i, i + (1 << 20)) }); };
    try {
      await ajouter(ligneSerrure(s));
      for (const id of ids) await ajouter(lignePiece((await lire<Piece>('coffre', id))!));
      await ajouter(ligneFin(ids.length));
    } catch (e) { if (surCell) await natif.fin({ garder: false }); throw e; }
    if (surCell) await natif.fin({ garder: true });
    else if (!(await remettre(new File(morceaux, nom, { type: 'application/octet-stream' })))) { choixJusque = 0; return false; }
    choixJusque = 0;
    return true;
  },
  /** Tout est déchiffré avant d'écrire quoi que ce soit : une sauvegarde abîmée ne change rien. */
  async restaurer(f: File, phrase: string): Promise<number> {
    const r = lireSauvegarde(await f.text()), k = await deverrouiller(phrase, r.serrure);
    let pieces: Piece[] = [];
    try { for (const p of r.pieces) { const fi = await lireFiche(k, p), c = await lireContenu(k, p); pieces.push(this.existe ? await fermerPiece(cle!, p.id, fi, c) : p); } }
    catch { throw new Error('Un document de cette sauvegarde est abîmé. Rien n’a été changé.'); }
    // Des besoins déjà notés ici sont plus récents que ceux d'une copie.
    if (this.existe && Object.keys(this.besoins.fiches).length) pieces = pieces.filter((p) => p.id !== BESOINS);
    for (const p of pieces) await ecrire('coffre', p);
    if (!this.existe) { await ecrire('coffre', r.serrure); this.existe = true; await this.ouvrir(phrase); }
    else this.documents = [...this.documents.filter((d) => !pieces.some((p) => p.id === d.id)), ...await Promise.all(pieces.map(async (p) => ({ ...(await lireFiche(cle!, p)), id: p.id })))].sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
    if (pieces.some((p) => p.id === BESOINS)) await this.lireBesoins();
    this.documents = this.documents.filter((d) => d.id !== BESOINS);
    choixJusque = 0; this.activite();
    return pieces.filter((p) => p.id !== BESOINS).length;
  },
  secret(actif: boolean) { if (surCell) void natif.secret({ actif }).catch(() => {}); },
  async nettoyer() { if (surCell) await natif.nettoyer().catch(() => {}); },
};

/** Version web : feuille de partage sur iPhone (« Enregistrer dans Fichiers »), téléchargement ailleurs. Faux si la personne annule. */
async function remettre(f: File): Promise<boolean> {
  if (iphone && navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f] }); return true; } catch (e) { if ((e as Error).name === 'AbortError') return false; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(f); a.download = f.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
  return true;
}

/** Ramène une photo à une taille raisonnable. La recréer enlève aussi la position GPS qu'elle contient. */
async function reduire(f: File): Promise<Uint8Array> {
  const b = await createImageBitmap(f).catch(() => { throw new Error('Je ne peux pas lire ce fichier. Prends une photo, un JPEG, un PNG ou un PDF.'); });
  const e = Math.min(1, COTE / Math.max(b.width, b.height)), c = document.createElement('canvas');
  c.width = Math.round(b.width * e); c.height = Math.round(b.height * e);
  const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height); b.close();
  const j = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/jpeg', 0.88));
  c.width = c.height = 0;
  if (!j) throw new Error('Cette photo est trop grande pour ce téléphone.');
  return new Uint8Array(await j.arrayBuffer());
}
