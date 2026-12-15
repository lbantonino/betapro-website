import { metierParId, type MetierId } from '@/content/metiers'
import { LANGUES, type Langue } from './i18n'

export type PageCle =
  | 'accueil'
  | 'services'
  | 'metier'
  | 'realisations'
  | 'aPropos'
  | 'contact'
  | 'mentions'
  | 'confidentialite'

const SEGMENTS: Record<Exclude<PageCle, 'accueil' | 'metier'>, Record<Langue, string>> = {
  services: { fr: 'services', nl: 'diensten' },
  realisations: { fr: 'realisations', nl: 'realisaties' },
  aPropos: { fr: 'a-propos', nl: 'over-ons' },
  contact: { fr: 'contact', nl: 'contact' },
  mentions: { fr: 'mentions-legales', nl: 'wettelijke-vermeldingen' },
  confidentialite: { fr: 'confidentialite', nl: 'privacy' },
}

export function chemin(page: PageCle, langue: Langue, metier?: MetierId): string {
  if (page === 'accueil') return `/${langue}`
  if (page === 'metier') {
    if (!metier) throw new Error('Une page métier demande un métier')
    return `/${langue}/${SEGMENTS.services[langue]}/${metierParId(metier).slug[langue]}`
  }
  return `/${langue}/${SEGMENTS[page][langue]}`
}

export function alternatives(page: PageCle, metier?: MetierId): Record<Langue, string> {
  return Object.fromEntries(LANGUES.map((l) => [l, chemin(page, l, metier)])) as Record<Langue, string>
}
