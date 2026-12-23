import { randomUUID } from 'node:crypto'
import { MAX_PHOTOS } from '@/lib/demandes/validation'
import { cloudinary, configurer } from './cloudinary'
import type { SignatureEnvoi } from './types'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/* Les photos jointes à un devis vont directement du navigateur vers un
   dossier privé de Cloudinary (type « authenticated ») : le serveur ne fait
   que signer l'envoi. Elles ne sont visibles que par une adresse signée. */
export const FORMATS = 'jpg,jpeg,png,webp,heic,heif'

/* Une photo de téléphone porte la position GPS de l'endroit où elle est prise :
   ici, l'adresse d'un client. Le navigateur l'efface en réduisant la photo, mais
   pas quand il ne sait pas la lire (photo d'iPhone déposée dans Chrome) : elle
   partait alors telle quelle. Cloudinary la retire donc à l'arrivée, avant de
   ranger la photo. Signé avec l'envoi : on ne peut pas s'en passer. Mesuré sur
   les quatre formats ; en JPEG à 95, une photo déjà réduite ne perd rien. */
export const NETTOYAGE = 'c_limit,f_jpg,fl_force_strip,h_3000,q_95,w_3000'

function dossierDemande(idDemande: string): string {
  if (!UUID.test(idDemande)) throw new Error(`Identifiant de demande invalide : ${idDemande}`)
  return `betapro/demandes/${idDemande}`
}

/* Une signature par photo, avec son nom : réutilisée, elle ne dépose rien de
   plus. Sans ce nom, elle laisserait envoyer des photos sans fin pendant une
   heure, jusqu'à remplir le compte Cloudinary et éteindre les images du site. */
export function signerEnvoiDevis(idDemande: string, nombre: number, maintenant: Date): SignatureEnvoi[] {
  const dossier = dossierDemande(idDemande)
  if (!Number.isInteger(nombre) || nombre < 1 || nombre > MAX_PHOTOS) {
    throw new Error(`Nombre de photos invalide : ${nombre}`)
  }
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    throw new Error("Cloudinary n'est pas configuré")
  }
  const timestamp = Math.floor(maintenant.getTime() / 1000)
  return Array.from({ length: nombre }, () => {
    const publicId = randomUUID()
    const signature = cloudinary.utils.api_sign_request(
      {
        allowed_formats: FORMATS,
        folder: dossier,
        overwrite: 'false',
        public_id: publicId,
        timestamp,
        transformation: NETTOYAGE,
        type: 'authenticated',
      },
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
      transformation: NETTOYAGE,
      publicId,
    }
  })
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
