import type { MetierId } from '@/content/metiers'
import type { Langue } from '@/lib/i18n'
import type { Moment } from '@/lib/rappel/config'

export type TravauxId = MetierId | 'autre'

export type StatutDemande = 'nouvelle' | 'prevue' | 'faite'

export type DemandeRappel = {
  type: 'rappel'
  id: string
  recueLe: string
  langue: Langue
  nom: string
  telephone: string
  email?: string
  statut: StatutDemande
  jour: string
  moment: Moment
  travaux?: TravauxId
  message?: string
  /** L'e-mail à Salvatore n'est pas parti : la relance le renvoie. */
  emailEnAttente?: true
}

export type DemandeDevis = {
  type: 'devis'
  id: string
  recueLe: string
  langue: Langue
  nom: string
  telephone: string
  email: string
  statut: StatutDemande
  commune: string
  travaux: TravauxId[]
  description: string
  photos: string[]
  /** L'e-mail à Salvatore n'est pas parti : la relance le renvoie. */
  emailEnAttente?: true
}

export type Demande = DemandeRappel | DemandeDevis

export type CodeErreur =
  | 'requis'
  | 'trop_long'
  | 'telephone_invalide'
  | 'email_invalide'
  | 'choix_invalide'
  | 'jour_indisponible'
  | 'trop_de_photos'

export type Validation<T> = { ok: true; donnees: T } | { ok: false; erreurs: Record<string, CodeErreur> }
