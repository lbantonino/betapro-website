import type { CleImage } from '@/content/images'
import { EMPLACEMENTS, SEUILS } from './emplacements'

/* Le message d'une photo trop petite, dit avec l'endroit où elle servirait. */
function endroit(cle: CleImage): string {
  if (cle === 'heros' || cle === 'herosRenover' || cle === 'herosFinir') return "le haut de l'accueil"
  if (cle === 'rappel') return 'la section « Être rappelé »'
  if (cle === 'services') return 'le haut de la page Services'
  if (cle === 'realisations') return 'le haut de la page Réalisations'
  if (cle === 'contact') return 'le haut de la page Contact'
  return `la page du métier « ${EMPLACEMENTS[cle].nom} »`
}

export function messageTropPetite(cle: CleImage): string {
  return `Cette photo est trop petite pour ${endroit(cle)}, elle serait floue. Choisissez une photo d'au moins ${SEUILS[cle]} px de large.`
}
