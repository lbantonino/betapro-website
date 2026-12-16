import type { Langue } from '@/lib/i18n'

/* Les images fixes du site, toutes dans Cloudinary sous betapro/site/.
   Les changer demande une mise en production. Les photos de chantier
   publiées depuis l'admin, elles, viennent de la galerie. */
export type CleImage =
  | 'heros'
  | 'renovationComplete'
  | 'rappel'
  | 'contact'
  | 'services'
  | 'grosOeuvre'
  | 'toiture'
  | 'carrelage'
  | 'plomberie'
  | 'electricite'
  | 'plafonnage'
  | 'constructionNeuve'

export type ImageFixe = { publicId: string; alt: Record<Langue, string>; position?: string }

export const IMAGES: Record<CleImage, ImageFixe> = {
  heros: {
    publicId: 'betapro/site/renovation-en-cours',
    alt: {
      fr: 'Pièce en rénovation, étançonnée, au sol encore couvert de gravats',
      nl: 'Kamer in renovatie, gestut, met puin op de vloer',
    },
  },
  renovationComplete: {
    publicId: 'betapro/site/renovation-murs',
    alt: {
      fr: 'Murs mis à nu pendant une rénovation, briques et plâtre apparents',
      nl: 'Blootgelegde muren tijdens een renovatie, met zichtbare bakstenen en pleister',
    },
  },
  rappel: {
    publicId: 'betapro/site/plans',
    alt: {
      fr: 'Homme qui consulte des plans de construction dans une pièce en travaux',
      nl: 'Man die bouwplannen bekijkt in een ruimte in opbouw',
    },
    position: 'center 30%',
  },
  contact: {
    publicId: 'betapro/site/salon-sombre',
    alt: {
      fr: 'Salon rénové aux tons sombres, canapé et table basse, mur à lattes éclairé',
      nl: 'Gerenoveerde woonkamer in donkere tinten, met zetel, salontafel en verlichte latwand',
    },
  },
  services: {
    publicId: 'betapro/site/maconnerie-blocs',
    alt: {
      fr: 'Maçon qui pose des blocs de béton au mortier',
      nl: 'Metselaar die betonblokken met mortel legt',
    },
  },
  grosOeuvre: {
    publicId: 'betapro/site/briques-truelle',
    alt: {
      fr: 'Truelle qui étale le mortier sur un mur de briques',
      nl: 'Truweel dat mortel op een bakstenen muur uitstrijkt',
    },
  },
  toiture: {
    publicId: 'betapro/site/toiture-tuiles',
    alt: {
      fr: 'Couvreurs qui posent des tuiles sur une charpente',
      nl: 'Dakwerkers die pannen op een dakgebinte leggen',
    },
  },
  carrelage: {
    publicId: 'betapro/site/sdb-carrelage-gris',
    alt: {
      fr: 'Salle de bain carrelée de gris, avec baignoire et douche',
      nl: 'Badkamer met grijze tegels, bad en douche',
    },
  },
  plomberie: {
    publicId: 'betapro/site/plombier-sdb',
    alt: {
      fr: 'Plombier au travail dans une salle de bain',
      nl: 'Loodgieter aan het werk in een badkamer',
    },
  },
  electricite: {
    publicId: 'betapro/site/electricien',
    alt: {
      fr: 'Électricien qui travaille sur un tableau électrique',
      nl: 'Elektricien aan het werk aan een zekeringkast',
    },
  },
  plafonnage: {
    publicId: 'betapro/site/plafonnage',
    alt: {
      fr: 'Mains qui lissent un enduit au platoir',
      nl: 'Handen die pleister gladstrijken met een spaan',
    },
  },
  constructionNeuve: {
    publicId: 'betapro/site/maison-contemporaine',
    alt: {
      fr: 'Maison contemporaine aux grandes baies vitrées, éclairée le soir',
      nl: 'Hedendaagse woning met grote ramen, verlicht bij avond',
    },
  },
}
