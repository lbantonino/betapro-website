import type { MetierId } from '@/content/metiers'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import { chemin, type PageCle } from '@/lib/routes'

export type LienMenu = { page: PageCle; libelle: string; href: string }

/* Les liens du menu principal, repris dans le pied de page. Réalisations
   n'y figure que si la galerie compte assez de photos. */
export function liensMenu(langue: Langue, galerieVisible: boolean): LienMenu[] {
  const t = TEXTES[langue].menu
  const liens: LienMenu[] = [
    { page: 'accueil', libelle: t.lienAccueil, href: chemin('accueil', langue) },
    { page: 'services', libelle: t.services, href: chemin('services', langue) },
    { page: 'realisations', libelle: t.realisations, href: chemin('realisations', langue) },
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

/** La demande de devis, en bas de la page Contact. */
export function lienDevis(langue: Langue): string {
  return `${chemin('contact', langue)}#devis`
}

export type ContextePage = { langue: Langue; page: PageCle; metier?: MetierId }

/* Les couleurs des liens de la barre du haut. Page en cours : le mot en
   rouge sur la barre noire, en noir sur la barre rouge. */
export const motCourant = 'text-rouge barre-rouge:text-noir'
export const motAutre = 'text-white/70 hover:text-white barre-rouge:text-white/85 barre-rouge:hover:text-white'
