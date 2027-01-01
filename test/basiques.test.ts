import { expect, test } from 'vitest';
import { PETITES } from '../src/content/petites';
import { imageDe, RAYONS, rayonDe } from '../src/content/rayons';
import { inventaire, reclasser } from '../src/lib/inventaire';
import { trouverAjout } from '../src/ui/rayons';

// Un bébé dans la famille ouvre le groupe « Bébé ».
inventaire.foyer = () => ({ personnes: 4, ages: [35, 35, 2, 0.5], jours: 3, animaux: true, eauEnPlus: 0, special: [] });
const sort = (q: string) => [...trouverAjout(q, 'maison').s.matchAll(/data-v="((?!autre)[^"]+)"/g)].map((m) => m[1]);
/** Ce qu'une maison contient, comme Simon le taperait. */
const MAISON = `pate a dent|pâte à dents|dentifrice|brosse a dents|antisudorifique|deodorant|desodorisant|lipstick|baume a levres|chapstick|rouge a levre|savon|shampoo|shampoing|shampooing|revitalisant|rasoir|peigne|brosse a cheveux|coupe ongle|q tips|cotons tiges|serviette|serviettes de bain|debarbouillette|kleenex|mouchoirs|papier de toilette|pq|essuie tout|scott towel|savon a vaisselle|eponge|savon a linge|tide|eau de javel|lysol|windex|vinaigre|balai|moppe|gants de caoutchouc|condoms|verres de contact|bouchons d'oreilles|creme a main|vaseline|parfum|creme solaire|tampons|sel|poivre|epices|sucre|cafe|the|farine|huile|huile d'olive|beurre|lait|pain|cereales|pates|riz|soupe|thon|jus|miel|confiture|sirop d'erable|ketchup|moutarde|mayonnaise|bonbons|chocolat|chips|biscuits|craquelins|barres tendres|compote|fruits en conserve|legumes|patates|oignons|oeufs|fromage|viande|poulet|biere|vin|boisson gazeuse|liqueur|eau|ziploc|papier d'aluminium|saran wrap|tupperware|glaciere|thermos|chaudron|poele|bouilloire|assiettes|ustensiles|fourchettes|verres|tasses|ouvre boite|napkins|litiere|laisse|nourriture a chat|croquettes|chargeur|chargeur de cell|fil usb|ampoule|lumiere|lampe de poche|flashlight|frontale|batteries|piles AA|power bar|extension|onduleur|chandelles|bougies|briquet|allumettes|lighter|bbq|charbon|propane|chaufferette|ventilateur|bois|oreiller|couverture|draps|douillette|matelas|sac de couchage|tente|bache|bas|chaussettes|bobettes|sous vetements|culottes|t-shirt|chandail|pantalon|jeans|pyjama|manteau|tuque|mitaines|gants|foulard|bottes|souliers|sandales|chapeau|casquette|lunettes de soleil|parapluie|impermeable|huile a moteur|lave glace|grattoir|pelle|sangles|bungee|fusible|marteau|tournevis|pinces|cle a molette|clous|vis|ruban a mesurer|colle|duct tape|tape|scotch tape|tie wrap|ty-rap|perceuse|scie|hache|corde|fil de fer|plastique|aiguille|fil a coudre|echelle|wd-40|trappe a souris|raid|cellulaire|cell|telephone|jumelles|montre|reveil|gps|radio|walkie talkie|sifflet|ecouteurs|cartes a jouer|jeux|livre|crayon|papier|cahier|passeport|argent|cash|cles|cle usb|ordinateur|laptop|sac a dos|valise|sacs a poubelle|couches|pampers|lingettes|wipes|creme de fesse|penaten|zincofax|purees|petits pots|lait maternise|biberon|suce|siege d'auto|poussette|porte bebe|doudou|toutou|jouets|bavette|petit pot|tylenol|tempra|advil|aspirine|gravol|pepto|vitamines|laxatif|pansements|diachylon|peroxyde|alcool|polysporin|thermometre|sirop pour la toux|halls|visine|reactine|benadryl|after bite|calamine|a535|cortisone|test covid|masques|purell|bequilles|ventolin|ciseaux|pince a sourcils|chasse moustique|extincteur|detecteur de fumee|generatrice|essence|bidon|chaudiere|seau|boyau d'arrosage|pompe|couverture de survie|lunettes|cadenas|hose|motdepasse`.split('|').filter((x) => x !== 'motdepasse');
test('ce qu’une maison contient se trouve en le tapant', () => {
  expect(MAISON.filter((q) => !sort(q).length)).toEqual([]);
});
test('la chose voulue est la première', () => {
  const v: Record<string, string> = { 'pate a dent': 'x-dentifrice', savon: 'mat-savon', shampoo: 'x-shampoing', antisudorifique: 'x-antisudorifique', deodorant: 'x-antisudorifique', 'baume a levres': 'x-levres', 'rouge a levre': 'x-maquillage', 'brosse a dents': 'x-dents', marteau: 'x-marteau', oreiller: 'x-oreiller', couverture: 'couverture', kleenex: 'x-mouchoirs', bas: 'x-bottes', 'savon a vaisselle': 'x-vaisselle-savon', 'savon a linge': 'x-lessive', 'ruban a mesurer': 'x-mesure', the: 'x-the', batteries: 'piles', cash: 'argent', 'detecteur de fumee': 'x-fumee' };
  for (const [q, t] of Object.entries(v)) expect(sort(q)[0], q).toBe(t);
  // Un avertisseur de fumée ne sent pas le monoxyde.
  expect(sort('detecteur de fumee')).not.toContain('co');
  expect(sort('lipstick')).toEqual(['x-levres', 'x-maquillage']);
});
test('chaque petite chose a un groupe, une image à elle et un seul numéro', () => {
  const g = RAYONS.flatMap((r) => r.l.map((x) => x[0]));
  for (const c of PETITES) { expect(rayonDe(c.id).id, c.id).toBe(c.groupe); expect(imageDe(c.id)).toBe(c.p); expect(g).not.toContain(c.id); expect(inventaire.essentiel(c.id)?.nom).toBe(c.nom); }
  expect(new Set(PETITES.map((c) => c.id)).size).toBe(PETITES.length);
});
test('noté sous « Autre chose » : rangé si le nom est exactement le sien', () => {
  const a = (nom: string, type = 'autre-hygiene') => reclasser({ id: '1', nom, type, qte: 2, dans: 's', depart: ['auto'] });
  expect(a('Pâte à dents')).toEqual({ id: '1', nom: 'Pâte à dents', type: 'x-dentifrice', qte: 2, dans: 's', depart: ['auto'] });
  expect([a('Shampoo').type, a('Shampoing').type, a('Marteaux', 'autre-outils').type, a('Marteau piqueur de Bob', 'autre-outils').type, a('Colgate', 'x-dents').type, a('Pâte à dents', 'x-dents').type]).toEqual(['x-shampoing', 'x-shampoing', 'autre-outils', 'autre-outils', 'x-dents', 'x-dentifrice']);
});
