import { beforeEach, expect, it, vi } from 'vitest';
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} }); vi.stubGlobal('window', new EventTarget());
const { GUIDES, guide } = await import('../src/content/guides');
const { MATERIEL, MATERIEL_GUIDES } = await import('../src/content/materiel');
const { materielDe, typeDe } = await import('../src/lib/materiel');
const { inventaire } = await import('../src/lib/inventaire');
const a = (nom: string, dans?: string, type = '', plus = {}) => ({ id: nom + dans, type, nom, qte: 1, dans, ...plus });
beforeEach(() => { inventaire.contenants = [{ id: 'maison', genre: 'lieu', nom: 'Maison', verifie: 0 }, { id: 's', genre: 'sac', nom: 'Sac de Simon', ou: 'Entrée', verifie: 0 }, { id: 'c', genre: 'lieu', nom: 'Chalet', loin: true, verifie: 0 }]; });

it('chaque matériel choisi pour un guide a une étape qui s’en sert', () => {
  const trous: string[] = [];
  for (const id of Object.keys(MATERIEL_GUIDES)) { const g = guide(id); if (!g) { trous.push(id); continue; } for (const t of materielDe(g, [])) if (t.etape < 0) trous.push(`${id} : ${t.m.id}`); }
  expect(trous).toEqual([]); expect(GUIDES.length).toBeGreaterThan(60);
});
it('le garrot : dans la maison et dans le sac, le sac d’abord, le chalet en dernier', () => {
  const t = materielDe(guide('hemorragie')!, [a('Vieux garrot', 'c'), a('Garrot CAT', undefined, 'mat-garrot'), a('Tourniquet', 's'), a('Garrot', 's', '', { qte: 0 })]).find((x) => x.m.id === 'garrot')!;
  expect(t.etape).toBe(2); expect(t.places.map((p) => [p.lieu, p.ou, p.loin])).toEqual([['Sac de Simon', 'Entrée', false], ['Maison', '', false], ['Chalet', '', true]]);
});
it('deux paquets au même endroit : l’endroit une seule fois', () => {
  const t = materielDe(guide('hemorragie')!, [a('Garrot', 's'), a('Garrot CAT', 's'), a('Garrot', 'c')]).find((x) => x.m.id === 'garrot')!;
  expect(t.places.map((p) => p.lieu)).toEqual(['Sac de Simon', 'Chalet']);
});
it('rien de noté : la trousse est à vérifier, mais jamais pour un garrot', () => {
  const l = materielDe(guide('hemorragie')!, [a('Trousse rouge', 's', 'soins')]), de = (id: string) => l.find((x) => x.m.id === id)!;
  expect(de('garrot').places.length + de('garrot').trousses.length).toBe(0); expect(de('compresse').places).toHaveLength(0); expect(de('compresse').trousses[0].lieu).toBe('Sac de Simon');
});
it('un type offert dans l’inventaire est toujours reconnu, et un nom voisin ne trompe pas', () => {
  for (const m of MATERIEL) expect(inventaire.essentiel(typeDe(m))?.nom, m.id).toBeTruthy();
  const vus = (g: string, nom: string) => materielDe(guide(g)!, [a(nom)]).filter((x) => x.places.length).map((x) => x.m.id);
  expect(vus('plaie', 'Gants d’hiver')).toEqual([]); expect(vus('plaie', 'Gants de nitrile')).toEqual(['gants']); expect(vus('allergie', 'EpiPen de Léa')).toEqual(['epinephrine']); expect(vus('eau-traiter', 'Filtre à huile')).toEqual([]); expect(vus('abri', 'Cordes de bois')).toEqual([]);
});
it('une trousse dans un sac : le chemin complet, l’endroit et la personne du sac', () => {
  inventaire.contenants = [...inventaire.contenants, { id: 't', genre: 'sac', nom: 'Trousse de premiers soins', dedans: 's', verifie: 0 }];
  const l = materielDe(guide('hemorragie')!, [a('Garrot', 't')]).find((x) => x.m.id === 'garrot')!;
  expect([l.places[0].lieu, l.places[0].ou]).toEqual(['Trousse de premiers soins, dans Sac de Simon', 'Entrée']);
  inventaire.contenants = inventaire.contenants.map((c) => (c.id === 's' ? { ...c, dedans: 'c' } : c));
  expect(materielDe(guide('hemorragie')!, [a('Garrot', 't')]).find((x) => x.m.id === 'garrot')!.places[0].loin).toBe(true);
});

/** Quelle chose de soins sert dans quelle fiche, relu à la main d'après les étapes. Un lien ajouté ou perdu fait échouer l'essai. */
const JUSTE: Record<string, string[]> = {
  'mat-garrot': ['hemorragie', 'membre-coupe'], 'x-hemostatique': ['hemorragie'], 'x-pression': ['hemorragie'], 'x-gaze': ['bandages', 'brulure', 'dent', 'engelure', 'hemorragie', 'membre-coupe', 'poitrine-ventre'], 'mat-gants': ['collet', 'plaie'],
  'mat-pansement': ['plaie'], 'x-steri': ['plaie'], 'x-onguent': ['plaie'], 'x-serum': ['plaie'], 'x-seringue': ['plaie'], 'mat-pince': ['tique'], 'x-antiseptique': [], 'x-ruban-medical': [], 'x-brulure': [], 'x-ampoule': [],
  'x-tensor': ['fracture'], 'mat-bandage': ['bandages', 'fracture'], 'mat-attelle': ['fracture'], 'x-froid': ['fracture'], 'x-ciseaux': ['bandages'],
  'mat-thermometre': ['fievre', 'frigo'], 'x-acetaminophene': ['fievre'], 'x-ibuprofene': ['fievre'], 'mat-aspirine': ['crise-cardiaque'], 'x-rhume': [],
  'x-nausee': [], 'x-diarrhee': [], 'x-estomac': [], 'mat-rehydratation': ['deshydratation', 'gastro'], 'x-allergie': [],
  'mat-epinephrine': ['allergie'], 'mat-naloxone': ['surdose'], 'mat-dea': ['rcr'], 'mat-glucose': ['diabete'], medicaments: [], 'x-antibio': [], 'x-pompe': ['asthme'], soins: [],
};
const fiches = (type: string, nom: string) => GUIDES.filter((g) => materielDe(g, [a(nom, undefined, type)]).some((t) => t.places.length)).map((g) => g.id).sort();
it('soins : chaque chose sert dans les bonnes fiches, et nulle part ailleurs', async () => {
  const { RAYONS } = await import('../src/content/rayons'), { USAGES } = await import('../src/content/usages'), soins = RAYONS.filter((r) => r.dans === 'sante').flatMap((r) => r.l.map((x) => x[0]));
  expect(Object.keys(JUSTE).sort()).toEqual([...soins].sort()); expect(Object.keys(USAGES).filter((t) => !soins.includes(t))).toEqual([]);
  expect(Object.fromEntries(soins.map((t) => [t, fiches(t, inventaire.essentiel(t)!.nom)]))).toEqual(JUSTE);
});
it('un nom de marque ou un nom voisin ne mène pas à la mauvaise fiche', () => {
  const l: [string, string, string[]][] = [['mat-pansement', 'Band-Aid', ['plaie']], ['autre-soins', 'Diachylon et plasteurs', ['plaie']], ['x-steri', 'Steri-Strip', ['plaie']], ['x-hemostatique', 'QuikClot', ['hemorragie']], ['x-pression', 'Pansement compressif israélien', ['hemorragie']],
    ['x-brulure', 'Pansement pour brûlure Burnshield', []], ['x-ampoule', 'Compeed', []], ['x-tensor', 'Bandage élastique', ['fracture']], ['x-froid', 'Compresses froides', ['fracture']], ['x-ruban-medical', 'Ruban médical', []], ['x-allergie', 'Benadryl', []]];
  for (const [t, n, f] of l) expect([n, fiches(t, n)]).toEqual([n, f]);
});
