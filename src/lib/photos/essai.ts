import type { Photo } from './types'

let compteur = 0

/* Une photo d'essai pour les tests, à compléter selon le cas. */
export function p(partiel: Partial<Photo> = {}): Photo {
  compteur += 1
  return {
    publicId: `betapro/realisations/essai-${compteur}`,
    largeur: 1600,
    hauteur: 1200,
    titre: { fr: `Photo ${compteur}`, nl: `Foto ${compteur}` },
    legende: { fr: 'Une légende', nl: 'Een onderschrift' },
    metier: 'carrelage',
    publiee: true,
    ordre: 0,
    demo: false,
    creeeLe: '2026-01-01T00:00:00Z',
    corbeilleLe: null,
    nlAVerifier: false,
    surRealisations: true,
    surService: true,
    ...partiel,
  }
}
