import { cloudinary, configurer } from './cloudinary'
import type { SignatureEnvoi } from './types'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/* Les photos jointes à un devis vont directement du navigateur vers un
   dossier privé de Cloudinary (type « authenticated ») : le serveur ne fait
   que signer l'envoi. Elles ne sont visibles que par une adresse signée. */
export const FORMATS = 'jpg,jpeg,png,webp,heic,heif'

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

/* Pour l'entretien : chaque dossier de demande avec la date de sa photo la
   plus récente. Les photos sont envoyées avant la demande elle-même : un
   dossier sans demande est celui d'un devis jamais envoyé. */
export async function listerPhotosDevis(): Promise<{ idDemande: string; creeLe: Date }[]> {
  if (!configurer()) return []
  const dernieres = new Map<string, Date>()
  let curseur: string | undefined
  do {
    const page: { resources: { public_id: string; created_at: string }[]; next_cursor?: string } =
      await cloudinary.api.resources({
        type: 'authenticated',
        resource_type: 'image',
        prefix: 'betapro/demandes/',
        max_results: 500,
        ...(curseur ? { next_cursor: curseur } : {}),
      })
    for (const photo of page.resources) {
      const idDemande = photo.public_id.split('/')[2]
      const creeLe = new Date(photo.created_at)
      const connue = dernieres.get(idDemande)
      if (idDemande && (!connue || connue < creeLe)) dernieres.set(idDemande, creeLe)
    }
    curseur = page.next_cursor
  } while (curseur)
  return [...dernieres].map(([idDemande, creeLe]) => ({ idDemande, creeLe }))
}
