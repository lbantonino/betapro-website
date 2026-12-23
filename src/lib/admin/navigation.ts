import { estCleImage } from '@/lib/photosSite/emplacements'
import { ecranPrincipal, estCibleRetour, type EcranAdmin } from './ecrans'

/* Les entrées de la colonne de navigation de l'admin, sur ordinateur. */
export type Rubrique = EcranAdmin | 'menu' | 'ajouter' | 'coordonnees' | 'corbeille'

const estEcran = (s: string | null): s is EcranAdmin => estCibleRetour(s) && s !== 'menu'

/* L'entrée à marquer pour l'adresse ouverte. La fiche d'une photo ou d'une
   réalisation garde celle de la page d'où l'on vient (?retour=) ; sans
   provenance valable, celle de la première page qui montre la photo. */
export function rubriqueActive(chemin: string, retour: string | null): Rubrique | null {
  if (chemin === '/admin') return 'menu'
  const [rubrique, ...suite] = chemin.split('/').slice(2)
  if (rubrique === 'ajouter' || rubrique === 'coordonnees' || rubrique === 'corbeille') return rubrique
  if (rubrique === 'site') {
    const ecran = suite.join('/')
    return estEcran(ecran) ? ecran : null
  }
  if (rubrique === 'photos') {
    const cle = suite[0] ?? ''
    if (!estCleImage(cle)) return null
    return estEcran(retour) ? retour : ecranPrincipal(cle)
  }
  if (rubrique === 'realisations') return estEcran(retour) ? retour : 'realisations'
  return null
}
