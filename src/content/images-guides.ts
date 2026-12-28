/** Images libres qui remplacent un dessin. Clé : guide, puis numéro d'étape à partir de 0 (« plus » : après les étapes). */
export interface ImageLibre { src: string; alt: string; legende?: string }
export const IMAGES: Record<string, { etapes: Record<number, ImageLibre>; plus?: ImageLibre[]; credit: string }> = {
  etouffement: {
    etapes: {
      2: { src: 'guides/poussees-ventre.webp', alt: 'À gauche, l’endroit où pousser : sous les côtes, au-dessus du nombril. À droite, quelqu’un derrière la personne, les bras autour de son ventre, pousse vers l’intérieur et le haut.' },
      4: { src: 'guides/bebe-dos.webp', alt: 'Bébé à plat ventre sur l’avant-bras appuyé sur la cuisse, tête plus basse que le corps, une main frappe entre les omoplates.' },
    },
    plus: [{ src: 'guides/poussees-poitrine.webp', alt: 'À gauche, le milieu du sternum. À droite, les bras passent sous les aisselles et tirent droit vers l’arrière.', legende: 'Femme enceinte, ou ventre trop gros : pousse au milieu de la poitrine' }],
    credit: 'Images : armée américaine, manuel MD0532, domaine public. Bébé : BruceBlaus, CC BY-SA 4.0, recadrée. Via Wikimedia Commons.',
  },
};
