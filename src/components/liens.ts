import type { MetierId } from '@/content/metiers'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import { chemin, type PageCle } from '@/lib/routes'

export type LienMenu = { page: PageCle; libelle: string; href: string }

/* Les liens du menu principal. Réalisations n'y figure que si la galerie
   compte assez de photos. */
export function liensMenu(langue: Langue, galerieVisible: boolean): LienMenu[] {
  const t = TEXTES[langue].menu
  const liens: LienMenu[] = [
    { page: 'services', libelle: t.services, href: chemin('services', langue) },
    { page: 'realisations', libelle: t.realisations, href: chemin('realisations', langue) },
    { page: 'aPropos', libelle: t.aPropos, href: chemin('aPropos', langue) },
    { page: 'contact', libelle: t.contact, href: chemin('contact', langue) },
  ]
  return galerieVisible ? liens : liens.filter((l) => l.page !== 'realisations')
}

/** La page du menu à marquer comme courante (une page métier relève de Services). */
export function pageDuMenu(page: PageCle): PageCle {
  return page === 'metier' ? 'services' : page
}

export function lienRappel(langue: Langue): string {
  return `${chemin('contact', langue)}#rappel`
}

export type ContextePage = { langue: Langue; page: PageCle; metier?: MetierId }
