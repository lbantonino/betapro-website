import { cloudinary } from '../photos/cloudinary'
import { FORMATS, NETTOYAGE } from '../photos/devis'
import type { SignatureEnvoi } from '../photos/types'
import type { Espace } from './espace'

/* Les photos de l'admin vont directement du navigateur vers le dossier de
   l'espace (essai ou production) : le serveur ne fait que signer l'envoi.
   Contrairement aux devis, elles sont publiques (type « upload »), puisque
   ce sont les photos affichées sur le site : raison de plus pour que Cloudinary
   efface leur position GPS avant de les ranger (NETTOYAGE). */
export function signerEnvoiAdmin(
  dossier: 'realisations' | 'site',
  espace: Espace,
  maintenant: Date,
): SignatureEnvoi {
  const dossierCloudinary = dossier === 'realisations' ? espace.dossierRealisations : espace.dossierSite
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    throw new Error("Cloudinary n'est pas configuré")
  }
  const timestamp = Math.floor(maintenant.getTime() / 1000)
  const signature = cloudinary.utils.api_sign_request(
    { allowed_formats: FORMATS, folder: dossierCloudinary, timestamp, transformation: NETTOYAGE, type: 'upload' },
    CLOUDINARY_API_SECRET,
  )
  return {
    cloudName: CLOUDINARY_CLOUD_NAME,
    apiKey: CLOUDINARY_API_KEY,
    timestamp,
    signature,
    dossier: dossierCloudinary,
    type: 'upload',
    formats: FORMATS,
    transformation: NETTOYAGE,
  }
}
