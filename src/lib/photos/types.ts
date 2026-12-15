import type { MetierId } from '@/content/metiers'
import type { Langue } from '@/lib/i18n'

/* Une photo de réalisation, rangée dans Cloudinary sous betapro/realisations/.
   Son titre, sa légende, son métier, son ordre et son état de publication
   sont gardés dans le contexte de la photo, chez Cloudinary. */
export type Photo = {
  publicId: string
  largeur: number
  hauteur: number
  titre: Record<Langue, string>
  legende: Record<Langue, string>
  metier: MetierId
  publiee: boolean
  ordre: number
  demo: boolean
  creeeLe: string
}

export type SignatureEnvoi = {
  cloudName: string
  apiKey: string
  timestamp: number
  signature: string
  dossier: string
  type: 'authenticated'
  /** Les formats acceptés, signés avec l'envoi : Cloudinary refuse le reste. */
  formats: string
}
