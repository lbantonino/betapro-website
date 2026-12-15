import type { DemandeDevis, DemandeRappel } from '@/lib/demandes/types'

/* Les demandes d'essai partagées par les tests. */
export const rappelFr: DemandeRappel = {
  type: 'rappel',
  id: '3f9c2b1e-8a7d-4c6b-9e5f-1a2b3c4d5e6f',
  recueLe: '2026-12-21T09:00:00.000Z',
  langue: 'fr',
  nom: 'Jean',
  telephone: '+32470123456',
  statut: 'nouvelle',
  jour: '2026-12-22',
  moment: 'soir',
}

export const rappelNl: DemandeRappel = { ...rappelFr, langue: 'nl' }

export const devisFr: DemandeDevis = {
  type: 'devis',
  id: '7a1d3c5e-2b4f-4a6c-8d9e-0f1a2b3c4d5e',
  recueLe: '2026-12-21T09:00:00.000Z',
  langue: 'fr',
  nom: 'Marie',
  telephone: '+32470123456',
  email: 'marie@example.be',
  statut: 'nouvelle',
  commune: 'Anderlecht',
  travaux: ['toiture', 'autre'],
  description: 'Refaire la toiture',
  photos: ['betapro/demandes/7a1d3c5e-2b4f-4a6c-8d9e-0f1a2b3c4d5e/abc'],
}
