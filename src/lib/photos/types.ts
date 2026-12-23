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
  /** La date (ISO) de la mise à la corbeille, ou null. */
  corbeilleLe: string | null
  /** La traduction néerlandaise vient d'une panne de DeepL : elle est à relire. */
  nlAVerifier: boolean
  /** Montrée sur la page Réalisations (galerie et mosaïque de l'accueil). */
  surRealisations: boolean
  /** Montrée sur la page de son service (« Nos réalisations en … »). */
  surService: boolean
}

export type SignatureEnvoi = {
  cloudName: string
  apiKey: string
  timestamp: number
  signature: string
  dossier: string
  /** « authenticated » pour les devis (privé), « upload » pour l'admin (public). */
  type: 'authenticated' | 'upload'
  /** Les formats acceptés, signés avec l'envoi : Cloudinary refuse le reste. */
  formats: string
  /** Ce que Cloudinary fait de la photo avant de la ranger, signé lui aussi (NETTOYAGE). */
  transformation: string
  /** Devis : le nom imposé, signé lui aussi. La signature ne vaut que pour cette photo. */
  publicId?: string
}
