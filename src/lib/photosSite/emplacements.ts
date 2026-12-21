import { IMAGES, type CleImage } from '@/content/images'
import type { ChoixPhoto } from './choix'

/* Module sans code serveur : les écrans du navigateur l'importent directement,
   sans tirer Cloudinary ni les e-mails. */

/* Largeur minimale, en pixels : les grandes photos de haut de page sont plus exigeantes. */
export const SEUILS: Record<CleImage, number> = {
  heros: 1600,
  herosRenover: 1600,
  herosFinir: 1600,
  services: 1600,
  realisations: 1600,
  contact: 1600,
  rappel: 800,
  grosOeuvre: 800,
  toiture: 800,
  carrelage: 800,
  plomberie: 800,
  electricite: 800,
  plafonnage: 800,
  constructionNeuve: 800,
  renovationComplete: 800,
}

export const GROUPES: { nom: 'Accueil' | 'Pages' | 'Métiers'; cles: CleImage[] }[] = [
  { nom: 'Accueil', cles: ['heros', 'herosRenover', 'herosFinir', 'rappel'] },
  { nom: 'Pages', cles: ['services', 'realisations', 'contact'] },
  {
    nom: 'Métiers',
    cles: ['grosOeuvre', 'toiture', 'carrelage', 'plomberie', 'electricite', 'plafonnage', 'constructionNeuve', 'renovationComplete'],
  },
]

/* Les noms et textes de la maquette « Photos du site ». */
const OU_METIER = 'Tuile de l’accueil, menu, page Services, haut de sa page'

export const EMPLACEMENTS: Record<CleImage, { nom: string; ou: string }> = {
  heros: { nom: 'Héros « Bâtir »', ou: '1re photo du haut de l’accueil, aperçu quand on partage le site' },
  herosRenover: { nom: 'Héros « Rénover »', ou: '2e photo du haut de l’accueil' },
  herosFinir: { nom: 'Héros « Finir »', ou: '3e photo du haut de l’accueil' },
  rappel: { nom: 'Être rappelé', ou: 'Section « Être rappelé » de l’accueil et des pages des métiers' },
  services: { nom: 'Construire', ou: 'Carte « Construire » de l’accueil, haut de la page Services' },
  realisations: { nom: 'Réalisations', ou: 'Haut de la page Réalisations' },
  contact: { nom: 'Contact', ou: 'Haut de la page Contact' },
  grosOeuvre: { nom: 'Gros œuvre et maçonnerie', ou: OU_METIER },
  toiture: { nom: 'Toiture', ou: OU_METIER },
  carrelage: { nom: 'Carrelage', ou: OU_METIER },
  plomberie: { nom: 'Plomberie et chauffage', ou: OU_METIER },
  electricite: { nom: 'Électricité', ou: OU_METIER },
  plafonnage: { nom: 'Plafonnage, peinture, isolation', ou: OU_METIER },
  constructionNeuve: { nom: 'Construction neuve', ou: OU_METIER },
  renovationComplete: { nom: 'Rénovation complète', ou: OU_METIER + ', fond de la carte « Rénover » de l’accueil' },
}

export function estCleImage(s: string): s is CleImage {
  return Object.hasOwn(IMAGES, s)
}

/* « Photo de démo » tant que la photo est celle livrée avec le site, y compris
   quand le client est revenu à elle ; « Votre photo » sinon. */
export function estPhotoDeDemo(cle: CleImage, choix: ChoixPhoto | undefined): boolean {
  return !choix || choix.publicId === IMAGES[cle].publicId
}

/* Les photos affichées par les emplacements : la photo actuelle et la « photo
   d'avant » (le retour en arrière possible). Les deux protègent leur fichier
   de l'effacement, surtout quand c'est une réalisation. */
export function publicIdsUtilises(choix: Partial<Record<CleImage, ChoixPhoto>>): Set<string> {
  const ids = new Set<string>()
  for (const c of Object.values(choix)) {
    if (!c) continue
    ids.add(c.publicId)
    if (c.avant) ids.add(c.avant.publicId)
  }
  return ids
}

/* Les emplacements dont la photo actuelle est celle-ci, dans l'ordre de GROUPES. */
export function emplacementsDe(publicId: string, choix: Partial<Record<CleImage, ChoixPhoto>>): CleImage[] {
  return GROUPES.flatMap((g) => g.cles).filter((cle) => choix[cle]?.publicId === publicId)
}
