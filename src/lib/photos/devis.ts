import { cloudinary, configurer } from './cloudinary'
import type { SignatureEnvoi } from './types'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/* Les photos jointes à un devis vont directement du navigateur vers un
   dossier privé de Cloudinary (type « authenticated ») : le serveur ne fait
   que signer l'envoi. Elles ne sont visibles que par une adresse signée. */
const FORMATS = 'jpg,jpeg,png,webp,heic,heif'

function dossierDemande(idDemande: string): string {
  if (!UUID.test(idDemande)) throw new Error(`Identifiant de demande invalide : ${idDemande}`)
  return `betapro/demandes/${idDemande}`
}

export function signerEnvoiDevis(idDemande: string, maintenant: Date): SignatureEnvoi {
  const dossier = dossierDemande(idDemande)
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    throw new Error("Cloudinary n'est pas configuré")
  }
  const timestamp = Math.floor(maintenant.getTime() / 1000)
  const signature = cloudinary.utils.api_sign_request(
    { allowed_formats: FORMATS, folder: dossier, timestamp, type: 'authenticated' },
    CLOUDINARY_API_SECRET,
  )
  return {
    cloudName: CLOUDINARY_CLOUD_NAME,
    apiKey: CLOUDINARY_API_KEY,
    timestamp,
    signature,
    dossier,
    type: 'authenticated',
    formats: FORMATS,
  }
}

export function urlPhotoDevis(publicId: string): string {
  configurer()
  return cloudinary.url(publicId, {
    type: 'authenticated',
    sign_url: true,
    secure: true,
    transformation: [{ fetch_format: 'auto', quality: 'auto', width: 2000, crop: 'limit' }],
  })
}

export async function supprimerPhotosDevis(idDemande: string): Promise<void> {
  const dossier = dossierDemande(idDemande)
  if (!configurer()) return
  await cloudinary.api.delete_resources_by_prefix(`${dossier}/`, { type: 'authenticated' })
  await cloudinary.api.delete_folder(dossier).catch(() => undefined)
}
