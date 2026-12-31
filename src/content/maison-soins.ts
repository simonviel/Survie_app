import type { Guide } from './types';

/** Soigner à la maison quand la clinique est loin ou fermée. D'après Québec.ca et Santé Canada. Aucune dose : l'étiquette et le pharmacien font foi. */
export const GUIDES_MAISON: Guide[] = [
  {
    id: 'fievre', cat: 'soins', titre: 'Fièvre, rhume, grippe, COVID', outil: 'doses',
    mots: 'fièvre température thermomètre enfant bébé chaud frissons tylenol advil acétaminophène ibuprofène rhume grippe covid toux gorge nez bouché sinus poumon',
    quand: 'Fièvre : 38,5 °C et plus au rectum, 38 °C dans la bouche ou l’oreille, 37,5 °C sous le bras.',
    appel: 'Urgence : bébé de moins de 3 mois avec 38 °C et plus, 40 °C et plus à tout âge, 36 °C et moins, respiration difficile, lèvres bleues, douleur forte à la poitrine, confusion, somnolence inhabituelle, personne qui réagit mal, aucune urine depuis 12 heures, première convulsion.',
    etapes: [
      'Prends la température. Au rectum avant 5 ans, sinon dans la bouche, au moins 20 minutes après avoir bu.',
      'Fais boire souvent, par petites quantités : environ 1,5 litre par jour pour un adulte, plus s’il a de la fièvre. C’est plus important que de manger.',
      'Habille légèrement, garde la pièce autour de 20 °C, laisse dormir.',
      'Médicament : seulement si la personne est inconfortable. Suis l’étiquette, selon le poids pour un enfant, et note l’heure.',
      'Reprends la température quelques fois par jour et note-la. Surveille surtout si la personne boit, urine et répond bien.',
      'Toux ou nez bouché : la personne dort dans une pièce à part, avec un masque quand quelqu’un entre. Ouvre une fenêtre quelques minutes par jour.',
    ],
    eviter: ['Pas d’aspirine avant 18 ans.', 'Pas d’acétaminophène avant 3 mois sans avis médical.', 'Pas de bain froid, de friction à l’alcool ni de ventilateur : les frissons font monter la température.', 'Pas de miel avant 1 an, ni de sirop contre la toux ou le rhume avant 6 ans.', 'Jamais deux produits contre le rhume ensemble : ils contiennent souvent le même médicament.'],
    savoir: ['Consulte si la fièvre dure plus de 48 heures chez un enfant, plus de 5 jours chez un adulte, ou revient après une journée sans fièvre.', 'Rhume ou grippe : consulte si ça s’aggrave après un mieux, ou si rien n’a changé après 7 jours. Les antibiotiques ne font rien contre un virus.', 'Quelqu’un qui a une maladie chronique ou peu de défenses consulte dès 38,5 °C.', 'Chaleur extrême et confusion sans infection : c’est peut-être un coup de chaleur, une urgence.'],
    sources: ['Québec.ca, fièvre chez l’enfant', 'Québec.ca, guide d’autosoins des maladies respiratoires', 'Santé Canada, produits contre la toux et le rhume pour enfants'],
  },
  {
    id: 'gastro', cat: 'soins', titre: 'Gastro : vomissements et diarrhée',
    mots: 'gastro vomir vomissement diarrhée ventre estomac virus crampes',
    quand: 'Dure d’habitude 1 à 3 jours. Le danger est le manque d’eau, surtout avant 2 ans et chez les aînés.',
    appel: 'Urgence : sang ou selles noires, vomi vert vif ou comme du marc de café, douleur intense au ventre, confusion, soif extrême sans urine depuis 12 heures, enfant qui refuse de boire depuis 4 heures.',
    etapes: [
      'Bois des sels de réhydratation par petites gorgées, tout de suite. La recette maison est dans le guide Déshydratation.',
      'Adulte : 100 à 240 ml après chaque diarrhée. Enfant : commence par 5 à 15 ml toutes les 5 à 15 minutes, puis augmente.',
      'Enfant qui vomit encore : attends 30 à 60 minutes, puis recommence avec de petites quantités.',
      'Bébé : continue l’allaitement, plus court et plus souvent, ou son lait habituel.',
      'Après 4 heures sans vomir, mange un peu : riz, pain, banane, viande maigre.',
      'Isole la personne : sa tasse, sa serviette, sa toilette ou sa chaudière. Lave tes mains au savon chaque fois. Désinfecte la toilette et les poignées : 5 ml de Javel non parfumée dans 750 ml d’eau, quelques minutes, puis rince.',
      'La personne malade ne cuisine pas pour les autres, jusqu’à 48 heures après la fin des symptômes.',
    ],
    eviter: ['Le gel à l’alcool marche mal contre la gastro : prends de l’eau et du savon.', 'Ne mélange jamais la Javel avec de l’ammoniaque, du vinaigre ou un autre nettoyant : le gaz est toxique.', 'Pas de médicament contre la diarrhée pour un enfant, ni s’il y a du sang ou de la fièvre.'],
    savoir: ['Consulte le jour même si rien ne s’améliore après 48 heures.', 'Plusieurs malades en même temps : pense à l’eau ou à un aliment. Refais bouillir l’eau.', 'Mal de tête et nausées chez tout le monde, sans diarrhée : pense au monoxyde de carbone et sortez.'],
    sources: ['Québec.ca, gastro-entérite', 'Québec.ca, s’hydrater et se réhydrater'],
  },
  {
    id: 'medicaments', cat: 'soins', titre: 'Prendre un médicament sans se tromper', outil: 'doses',
    mots: 'médicament pilule dose acétaminophène tylenol ibuprofène advil douleur antidouleur surdose étiquette périmé ordonnance carnet',
    appel: 'Trop pris, même sans symptôme : Centre antipoison, 1 800 463-5060, jour et nuit. Personne inconsciente : 911.',
    etapes: [
      'Vérifie que les autres produits n’ont pas le même ingrédient. L’acétaminophène est dans beaucoup de sirops et de comprimés contre le rhume.',
      'Enfant : dose selon le poids, avec la seringue ou la cuillère du produit, jamais une cuillère de cuisine.',
      'Note l’heure et la dose tout de suite. À plusieurs pour soigner, c’est ce qui évite la double dose.',
    ],
    eviter: ['Acétaminophène : jamais plus de 4 000 mg en 24 heures pour un adulte, tous produits compris. Moins avec de l’alcool ou une maladie du foie.', 'Ibuprofène : pas sans avis si tu es enceinte, déshydraté, si tu as un ulcère, une maladie des reins ou du cœur, ou si tu prends un anticoagulant.', 'Ne partage pas une ordonnance et ne finis pas de vieux antibiotiques.', 'N’arrête pas d’un coup un médicament de tous les jours pour en économiser. Demande au pharmacien.'],
    savoir: ['Au Québec, un pharmacien peut prolonger une ordonnance. Fais-le avant d’être à sec.', 'Insuline, sirop d’antibiotique et gouttes : souvent à garder au froid. Demande d’avance quoi faire en panne.'],
    sources: ['Santé Canada, acétaminophène', 'Québec.ca, fièvre chez l’enfant'],
  },
];
