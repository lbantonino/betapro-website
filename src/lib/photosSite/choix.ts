import { IMAGES, type CleImage, type ImageFixe } from '@/content/images'
import type { Langue } from '@/lib/i18n'
import type { Espace } from '../admin/espace'
import { conservationDepassee } from '../admin/conservation'
import type { ResultatAdmin } from '../admin/realisations'
import { decisionNl } from '../admin/retraduction'
import { traduireVersNl, type DependancesTraduction } from '../admin/traduction'
import type { StockageJson } from '../stockage'

export type ImagesSite = Record<CleImage, ImageFixe>

type Version = { publicId: string; position?: string; alt: Record<Langue, string> }

/* Le choix du client pour une photo fixe, rangé sous « photos-site/<cle> ».
   « avant » est l'unique retour en arrière ; « aEffacer » liste les photos
   quittées, que l'entretien mensuel supprimera de Cloudinary. */
export type ChoixPhoto = Version & {
  altNlAVerifier: boolean
  remplaceeLe: string
  avant: (Version & { remplaceeLe: string }) | null
  aEffacer: { publicId: string; depuis: string }[]
}

/* Largeur minimale, en pixels : les grandes photos de haut de page sont plus exigeantes. */
export const SEUILS: Record<CleImage, number> = {
  heros: 1600,
  herosRenover: 1600,
  herosFinir: 1600,
  services: 1600,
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
  { nom: 'Pages', cles: ['services', 'contact'] },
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

const PREFIXE = 'photos-site/'
const ALT_MAX = 160
const POSITION = /^(\d{1,3})% (\d{1,3})%$/

export function estCleImage(s: string): s is CleImage {
  return Object.hasOwn(IMAGES, s)
}

/** Le choix d'une seule clé, lu à l'instant. */
export async function lireChoixDe(s: StockageJson, cle: string): Promise<ChoixPhoto | null> {
  return s.lire<ChoixPhoto>(PREFIXE + cle)
}

export async function lireChoix(s: StockageJson): Promise<Partial<Record<CleImage, ChoixPhoto>>> {
  const choix: Partial<Record<CleImage, ChoixPhoto>> = {}
  for (const cle of await s.lister(PREFIXE)) {
    const nom = cle.slice(PREFIXE.length)
    if (!estCleImage(nom)) continue
    const valeur = await s.lire<ChoixPhoto>(cle)
    if (valeur) choix[nom] = valeur
  }
  return choix
}

/* Le choix remplace publicId, texte alternatif et point important ; tout le
   reste vient d'IMAGES. */
export function fusionnerImages(choix: Partial<Record<CleImage, ChoixPhoto>>): ImagesSite {
  const images = { ...IMAGES }
  for (const cle of Object.keys(IMAGES) as CleImage[]) {
    const c = choix[cle]
    if (!c) continue
    images[cle] = { publicId: c.publicId, alt: c.alt, ...(c.position ? { position: c.position } : {}) }
  }
  return images
}

export type DependancesPhotosSite = {
  stockage: StockageJson
  espace: Espace
  traduction: DependancesTraduction
  maintenant: () => Date
}

export type NouvellePhoto = { publicId: string; largeur: number; position: string; altFr: string; altNl?: string }

type Refus = Extract<ResultatAdmin, { etat: 'refuse' }>
const refus = (raison: Refus['raison']): Refus => ({ etat: 'refuse', raison })

function dansLeDossier(publicId: string, espace: Espace): boolean {
  const debut = `${espace.dossierSite}/`
  if (!publicId.startsWith(debut)) return false
  const nom = publicId.slice(debut.length)
  return nom !== '' && !nom.includes('/')
}

function positionValide(p: string): boolean {
  const m = POSITION.exec(p)
  return !!m && Number(m[1]) <= 100 && Number(m[2]) <= 100
}

/* Une photo encore citée dans IMAGES (les photos par défaut) ne s'efface jamais :
   « heros » et « constructionNeuve » partagent le même fichier. */
const citeeDansImages = (publicId: string) => Object.values(IMAGES).some((i) => i.publicId === publicId)

const versionDe = (v: Version, remplaceeLe: string) => ({
  publicId: v.publicId,
  ...(v.position ? { position: v.position } : {}),
  alt: v.alt,
  remplaceeLe,
})

/* La photo affichée aujourd'hui : le choix du client, sinon la photo par défaut. */
const actuelle = (cle: CleImage, choix: ChoixPhoto | null): Version => choix ?? IMAGES[cle]

/* Ajoute à la liste « à effacer » les photos quittées, sauf celles encore utiles. */
function aEffacerAvec(
  existant: ChoixPhoto['aEffacer'],
  quittees: string[],
  encoreUtiles: string[],
  depuis: string,
): ChoixPhoto['aEffacer'] {
  const liste = [...existant]
  for (const publicId of quittees) {
    if (citeeDansImages(publicId) || encoreUtiles.includes(publicId) || liste.some((x) => x.publicId === publicId)) continue
    liste.push({ publicId, depuis })
  }
  return liste
}

export async function remplacerPhoto(cle: CleImage, n: NouvellePhoto, d: DependancesPhotosSite): Promise<ResultatAdmin> {
  // Tout est vérifié avant la moindre traduction ou écriture.
  if (!dansLeDossier(n.publicId, d.espace)) return refus('hors_dossier')
  if (!positionValide(n.position)) return refus('position_invalide')
  const altFr = n.altFr.trim()
  const altNlSaisi = (n.altNl ?? '').trim()
  if (!altFr) return refus('texte_manquant')
  if (altFr.length > ALT_MAX || altNlSaisi.length > ALT_MAX) return refus('texte_trop_long')
  if (!(n.largeur >= SEUILS[cle])) return refus('trop_petite')

  let altNl = altNlSaisi
  let aVerifier = false
  if (!altNl) {
    const r = await traduireVersNl([altFr], d.traduction)
    if (r.etat === 'epuise') return refus('nl_manquant')
    altNl = r.textes[0]
    aVerifier = r.aVerifier
  }

  const cleStockage = PREFIXE + cle
  const ancien = await d.stockage.lire<ChoixPhoto>(cleStockage)
  const courante = actuelle(cle, ancien)
  const maintenant = d.maintenant().toISOString()
  // Réenregistrer la même photo (point déplacé, texte changé) n'est pas un remplacement :
  // le retour en arrière et la liste à effacer restent tels quels.
  if (courante.publicId === n.publicId) {
    const meme: ChoixPhoto = {
      ...(ancien ?? { remplaceeLe: maintenant, avant: null, aEffacer: [] }),
      publicId: n.publicId,
      position: n.position,
      alt: { fr: altFr, nl: altNl },
      altNlAVerifier: aVerifier,
    }
    await d.stockage.ecrire(cleStockage, meme)
    return { etat: 'ok' }
  }
  const quittee = ancien?.avant?.publicId
  const choix: ChoixPhoto = {
    publicId: n.publicId,
    position: n.position,
    alt: { fr: altFr, nl: altNl },
    altNlAVerifier: aVerifier,
    remplaceeLe: maintenant,
    avant: versionDe(courante, maintenant),
    // L'ancien « avant » n'a plus de retour possible : il part à l'entretien.
    aEffacer: aEffacerAvec(ancien?.aEffacer ?? [], quittee ? [quittee] : [], [n.publicId, courante.publicId], maintenant),
  }
  await d.stockage.ecrire(cleStockage, choix)
  return { etat: 'ok' }
}

export async function revenirPhotoAvant(cle: CleImage, d: DependancesPhotosSite): Promise<ResultatAdmin> {
  const cleStockage = PREFIXE + cle
  const ancien = await d.stockage.lire<ChoixPhoto>(cleStockage)
  if (!ancien?.avant) return refus('introuvable')
  // Passé 30 jours, l'entretien mensuel efface cette photo : plus de retour possible.
  if (conservationDepassee(ancien.avant.remplaceeLe, d.maintenant())) return refus('introuvable')

  const maintenant = d.maintenant().toISOString()
  const retour: Version = { publicId: ancien.avant.publicId, alt: ancien.avant.alt, ...(ancien.avant.position ? { position: ancien.avant.position } : {}) }
  const choix: ChoixPhoto = {
    ...retour,
    altNlAVerifier: false,
    remplaceeLe: maintenant,
    avant: null,
    aEffacer: aEffacerAvec(ancien.aEffacer, [ancien.publicId], [retour.publicId], maintenant),
  }
  await d.stockage.ecrire(cleStockage, choix)
  return { etat: 'ok' }
}

export async function modifierTexteAlt(cle: CleImage, t: { altFr: string; altNl: string }, d: DependancesPhotosSite): Promise<ResultatAdmin> {
  const altFr = t.altFr.trim()
  const altNlSaisi = t.altNl.trim()
  if (!altFr) return refus('texte_manquant')
  if (altFr.length > ALT_MAX || altNlSaisi.length > ALT_MAX) return refus('texte_trop_long')

  const cleStockage = PREFIXE + cle
  const ancien = await d.stockage.lire<ChoixPhoto>(cleStockage)
  const courante = actuelle(cle, ancien)
  const decision = decisionNl({ frAvant: courante.alt.fr, frApres: altFr, nlAvant: courante.alt.nl, nlSaisi: altNlSaisi })

  let altNl = altNlSaisi
  let aVerifier = ancien?.altNlAVerifier ?? false
  // Un néerlandais corrigé à la main n'a plus besoin d'être vérifié.
  if (decision === 'garder' && altNl !== courante.alt.nl) aVerifier = false

  // Néerlandais vide, ou français changé sans que le néerlandais l'ait été : on traduit.
  if (decision === 'retraduire' || !altNl) {
    const r = await traduireVersNl([altFr], d.traduction)
    if (r.etat === 'epuise') {
      // Un champ vide ne peut pas rester vide ; un néerlandais périmé est gardé, à vérifier.
      if (!altNl) return refus('nl_manquant')
      aVerifier = true
    } else {
      altNl = r.textes[0]
      aVerifier = r.aVerifier
    }
  }

  const maintenant = d.maintenant().toISOString()
  const choix: ChoixPhoto = {
    ...(ancien ?? {
      publicId: courante.publicId,
      ...(courante.position ? { position: courante.position } : {}),
      remplaceeLe: maintenant,
      avant: null,
      aEffacer: [],
    }),
    alt: { fr: altFr, nl: altNl },
    altNlAVerifier: aVerifier,
  } as ChoixPhoto
  await d.stockage.ecrire(cleStockage, choix)
  return { etat: 'ok' }
}
