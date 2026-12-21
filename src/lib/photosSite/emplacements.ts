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

/* Le nom de chaque photo fixe dans l'admin ; où elle s'affiche : ouEst (lib/admin/ecrans). */
export const EMPLACEMENTS: Record<CleImage, { nom: string }> = {
  heros: { nom: 'Héros « Bâtir »' },
  herosRenover: { nom: 'Héros « Rénover »' },
  herosFinir: { nom: 'Héros « Finir »' },
  rappel: { nom: 'Être rappelé' },
  services: { nom: 'Construire' },
  realisations: { nom: 'Réalisations' },
  contact: { nom: 'Contact' },
  grosOeuvre: { nom: 'Gros œuvre et maçonnerie' },
  toiture: { nom: 'Toiture' },
  carrelage: { nom: 'Carrelage' },
  plomberie: { nom: 'Plomberie et chauffage' },
  electricite: { nom: 'Électricité' },
  plafonnage: { nom: 'Plafonnage, peinture, isolation' },
  constructionNeuve: { nom: 'Construction neuve' },
  renovationComplete: { nom: 'Rénovation complète' },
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
