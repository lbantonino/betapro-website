import { estMetier, type MetierId } from '@/content/metiers'
import type { Photo } from './types'

/** Le nombre de vraies photos qu'il faut pour montrer la galerie. */
export const MINIMUM_GALERIE = 4

/** Le nombre de photos d'un métier qu'il faut pour montrer « Nos réalisations en … »
    sur sa page : en dessous, la section paraîtrait vide. */
export const MINIMUM_CHANTIERS = 3

type Ressource = {
  public_id: string
  width: number
  height: number
  created_at: string
  tags?: string[]
  context?: { custom?: Record<string, string> } | Record<string, string>
}

/* Le contexte arrive rangé sous `custom` dans l'API d'administration, et à
   plat dans l'API de recherche : les deux formes sont acceptées. */
function lireContexte(r: Ressource): Record<string, string> {
  const c = r.context
  if (!c) return {}
  if ('custom' in c && c.custom && typeof c.custom === 'object') return c.custom
  return c as Record<string, string>
}

export function depuisRessource(r: Ressource): Photo | null {
  const c = lireContexte(r)
  const titre = { fr: c.titre_fr?.trim() ?? '', nl: c.titre_nl?.trim() ?? '' }
  if (!estMetier(c.metier) || !titre.fr || !titre.nl) return null
  return {
    publicId: r.public_id,
    largeur: r.width,
    hauteur: r.height,
    titre,
    legende: { fr: c.legende_fr?.trim() ?? '', nl: c.legende_nl?.trim() ?? '' },
    metier: c.metier,
    publiee: c.publiee === '1',
    ordre: Number.parseInt(c.ordre ?? '', 10) || 0,
    demo: r.tags?.includes('demo') ?? false,
    creeeLe: r.created_at,
    corbeilleLe: c.corbeille?.trim() || null,
    nlAVerifier: c.nl_a_verifier === '1',
    // Seul « 0 » veut dire non : une réalisation ancienne, sans clé, reste visible partout.
    surRealisations: c.sur_realisations !== '0',
    surService: c.sur_service !== '0',
  }
}

export function trierPhotos(p: Photo[]): Photo[] {
  return [...p].sort((a, b) => a.ordre - b.ordre || b.creeeLe.localeCompare(a.creeeLe))
}

export function photosVisibles(p: Photo[], o: { demoVisibles: boolean }): Photo[] {
  return trierPhotos(p.filter((x) => x.publiee && !x.corbeilleLe && (o.demoVisibles || !x.demo)))
}

/** Les photos cochées pour la page Réalisations (galerie et mosaïque de l'accueil). */
export function pourGalerie(p: Photo[]): Photo[] {
  return p.filter((x) => x.surRealisations)
}

/** Les photos d'un métier cochées pour la page de son service. */
export function pourService(p: Photo[], metier: MetierId): Photo[] {
  return p.filter((x) => x.surService && x.metier === metier)
}

/** Une liste de réalisations de l'admin : la galerie (filtrée par métier ou non)
    ou la section « Nos réalisations en … » de la page d'un service. */
export type ListeOrdre = { liste: 'galerie'; metier: MetierId | null } | { liste: 'service'; metier: MetierId }

export function dansListe(p: Photo, vue: ListeOrdre): boolean {
  if (vue.liste === 'service') return p.surService && p.metier === vue.metier
  return p.surRealisations && (vue.metier === null || p.metier === vue.metier)
}

/** La galerie (menu, section de l'accueil, page) n'apparaît qu'à partir de 4 photos cochées pour elle. */
export function galerieVisible(visibles: Photo[]): boolean {
  return pourGalerie(visibles).length >= MINIMUM_GALERIE
}

/** Les photos que la galerie montre vraiment : aucune tant qu'elle n'apparaît pas. */
export function galerieAffichee(visibles: Photo[]): Photo[] {
  return galerieVisible(visibles) ? pourGalerie(visibles) : []
}

/** Les chantiers que la page d'un service montre vraiment : aucun sous MINIMUM_CHANTIERS. */
export function chantiersAffiches(visibles: Photo[], metier: MetierId): Photo[] {
  const chantiers = pourService(visibles, metier)
  return chantiers.length >= MINIMUM_CHANTIERS ? chantiers : []
}

/** PHOTOS_DEMO=masquees retire les photos de démonstration des réalisations. */
export function photosDemoAffichees(): boolean {
  return process.env.PHOTOS_DEMO !== 'masquees'
}
