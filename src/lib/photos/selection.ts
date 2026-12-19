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
  }
}

export function trierPhotos(p: Photo[]): Photo[] {
  return [...p].sort((a, b) => a.ordre - b.ordre || b.creeeLe.localeCompare(a.creeeLe))
}

export function photosVisibles(p: Photo[], o: { demoVisibles: boolean }): Photo[] {
  return trierPhotos(p.filter((x) => x.publiee && !x.corbeilleLe && (o.demoVisibles || !x.demo)))
}

/** La galerie (menu, section de l'accueil, page) n'apparaît qu'à partir de 4 photos. */
export function galerieVisible(visibles: Photo[]): boolean {
  return visibles.length >= MINIMUM_GALERIE
}

/** La photo d'une tuile ou d'un en-tête de métier : jamais une photo de démo. */
export function photoDuMetier(visibles: Photo[], metier: MetierId): Photo | null {
  return visibles.find((x) => x.metier === metier && !x.demo) ?? null
}

/** PHOTOS_DEMO=masquees retire les photos de démonstration des réalisations. */
export function photosDemoAffichees(): boolean {
  return process.env.PHOTOS_DEMO !== 'masquees'
}
