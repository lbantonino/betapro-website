import type { Langue } from '@/lib/i18n'

/* Les images fixes du site, toutes dans Cloudinary sous betapro/site/.
   Les changer demande une mise en production. Les photos de chantier
   publiées depuis l'admin, elles, viennent de la galerie. */
export type CleImage =
  | 'heros'
  | 'herosRenover'
  | 'herosFinir'
  | 'renovationComplete'
  | 'rappel'
  | 'contact'
  | 'services'
  | 'realisations'
  | 'grosOeuvre'
  | 'toiture'
  | 'carrelage'
  | 'plomberie'
  | 'electricite'
  | 'plafonnage'
  | 'constructionNeuve'

export type ImageFixe = { publicId: string; alt: Record<Langue, string>; position?: string }

export const IMAGES: Record<CleImage, ImageFixe> = {
  /* Le fond de l'accueil : trois photos qui se relaient, une par mot du
     titre. Bâtir, une maison neuve ; rénover, une cuisine ; finir, une
     salle de bain. La première sert aussi d'aperçu dans les partages. */
  heros: {
    publicId: 'betapro/site/maison-contemporaine',
    alt: {
      fr: 'Maison contemporaine aux grandes baies vitrées, éclairée le soir',
      nl: 'Hedendaagse woning met grote ramen, verlicht bij avond',
    },
  },
  herosRenover: {
    publicId: 'betapro/site/cuisine',
    alt: {
      fr: 'Cuisine blanche ouverte, avec îlot central et plancher en bois',
      nl: 'Witte open keuken met kookeiland en houten vloer',
    },
  },
  herosFinir: {
    publicId: 'betapro/site/sdb-marbre',
    alt: {
      fr: 'Salle de bain en marbre clair, vasque suspendue et éclairage indirect',
      nl: 'Badkamer in licht marmer, met hangende wastafel en indirecte verlichting',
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
  realisations: {
    publicId: 'betapro/site/cuisine',
    alt: {
      fr: 'Cuisine blanche ouverte, avec îlot central et plancher en bois',
      nl: 'Witte open keuken met kookeiland en houten vloer',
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
