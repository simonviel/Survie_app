import { Capacitor, registerPlugin } from '@capacitor/core';
import { maj } from './maj';

/** Livres Kiwix : catalogue proposé et pont vers le lecteur Android (Livres.kt). */
export interface Offre { id: string; dossier: string; titre: string; desc: string; mo: number }
export interface Livre { id: string; titre: string; perso: boolean; etat: 'pret' | 'telechargement' | 'attente' | 'verification' | 'erreur'; octets?: number; recus?: number; total?: number; detail?: string }
export interface Trouvaille { livre: string; titre: string; chemin: string }

// Tailles relevées sur download.kiwix.org en décembre 2026. L'app prend toujours l'édition la plus récente.
export const CATALOGUE: Offre[] = [
  { id: 'wikipedia_fr_medicine_nopic', dossier: 'wikipedia', titre: 'Wikipédia médecine', desc: 'En français, sans images', mo: 306 },
  { id: 'zimgit-medicine_en', dossier: 'other', titre: 'Premiers soins et médecine', desc: '12 manuels en anglais', mo: 67 },
  { id: 'zimgit-water_en', dossier: 'other', titre: 'Trouver et traiter l’eau', desc: '7 manuels en anglais', mo: 20 },
  { id: 'zimgit-food-preparation_en', dossier: 'other', titre: 'Préparer et conserver la nourriture', desc: 'Manuels en anglais', mo: 93 },
  { id: 'zimgit-knots_en', dossier: 'other', titre: 'Nœuds', desc: 'Manuels en anglais', mo: 27 },
  { id: 'zimgit-post-disaster_en', dossier: 'other', titre: 'Après une catastrophe', desc: 'Manuels en anglais', mo: 615 },
  { id: 'nhs.uk_en_medicines', dossier: 'zimit', titre: 'Médicaments, service de santé britannique', desc: 'En anglais. Noms et doses du Royaume-Uni : ton pharmacien passe avant', mo: 15 },
  { id: 'usda-2015_en', dossier: 'other', titre: 'Conserves maison, guide USDA', desc: 'En anglais, recettes vérifiées', mo: 19 },
  { id: 'ham.stackexchange.com_en_all', dossier: 'stack_exchange', titre: 'Radioamateur', desc: 'Questions et réponses, en anglais', mo: 74 },
  { id: 'outdoors.stackexchange.com_en_all', dossier: 'stack_exchange', titre: 'Plein air', desc: 'Questions et réponses, en anglais', mo: 135 },
  { id: 'gardening.stackexchange.com_en_all', dossier: 'stack_exchange', titre: 'Jardin et potager', desc: 'Questions et réponses, en anglais', mo: 933 },
  { id: 'diy.stackexchange.com_en_all', dossier: 'stack_exchange', titre: 'Réparer la maison', desc: 'Questions et réponses, en anglais', mo: 2086 },
  { id: 'mechanics.stackexchange.com_en_all', dossier: 'stack_exchange', titre: 'Mécanique auto', desc: 'Questions et réponses, en anglais', mo: 326 },
  { id: 'ifixit_fr_all', dossier: 'ifixit', titre: 'Réparations iFixit', desc: 'En français, avec photos', mo: 3480 },
];

interface PluginLivres {
  etat(): Promise<{ livres: Livre[] }>;
  telecharger(o: { id: string; dossier: string; titre: string }): Promise<void>;
  retirer(o: { id: string }): Promise<void>;
  ajouter(): Promise<{ id?: string }>;
  chercher(o: { q: string }): Promise<{ resultats: Trouvaille[] }>;
  ouvrir(o: { id: string; chemin?: string }): Promise<void>;
}
const natif = registerPlugin<PluginLivres>('Livres');

const enCours = (l: Livre) => l.etat !== 'pret' && l.etat !== 'erreur';
export const livres = {
  disponible: Capacitor.isNativePlatform(),
  liste: [] as Livre[],
  abonnes: new Set<() => void>(),
  minuterie: undefined as ReturnType<typeof setTimeout> | undefined,
  /** Relit l'état, et recommence tant qu'un livre se télécharge ou se vérifie. */
  async rafraichir() {
    if (!this.disponible) return;
    clearTimeout(this.minuterie);
    this.liste = (await natif.etat()).livres;
    this.abonnes.forEach((f) => f());
    if (this.liste.some(enCours)) this.minuterie = setTimeout(() => void this.rafraichir(), 1500);
  },
  async telecharger(o: Offre) { await natif.telecharger({ id: o.id, dossier: o.dossier, titre: o.titre }); await this.rafraichir(); },
  async retirer(id: string) { await natif.retirer({ id }); await this.rafraichir(); },
  async ajouter() { maj.occupeJusque = Date.now() + 5 * 60_000; const r = await natif.ajouter(); await this.rafraichir(); return !!r.id; },
  ouvrir: (id: string, chemin?: string) => natif.ouvrir({ id, ...(chemin ? { chemin } : {}) }),
  async chercher(q: string) { return this.liste.some((l) => l.etat === 'pret') ? (await natif.chercher({ q })).resultats : []; },
};
export const taille = (mo: number) => (mo >= 1000 ? `${(mo / 1024).toFixed(1).replace('.', ',')} Go` : `${Math.max(1, Math.round(mo))} Mo`);
