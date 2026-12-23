import type { SignatureEnvoi } from './types'

/* Envoie une photo du navigateur directement à Cloudinary, avec la
   signature donnée par le serveur. Renvoie son identifiant, qui doit se
   trouver dans le dossier de la demande. */
export async function televerserPhoto(
  fichier: Blob,
  s: SignatureEnvoi,
  fetcher: typeof fetch = fetch,
): Promise<string> {
  const corps = new FormData()
  corps.append('file', fichier)
  corps.append('api_key', s.apiKey)
  corps.append('timestamp', String(s.timestamp))
  corps.append('signature', s.signature)
  corps.append('folder', s.dossier)
  corps.append('type', s.type)
  corps.append('allowed_formats', s.formats)
  corps.append('transformation', s.transformation)
  if (s.publicId) {
    corps.append('public_id', s.publicId)
    corps.append('overwrite', 'false')
  }
  const reponse = await fetcher(`https://api.cloudinary.com/v1_1/${s.cloudName}/image/upload`, {
    method: 'POST',
    body: corps,
  })
  if (!reponse.ok) throw new Error(`Cloudinary a refusé la photo (${reponse.status})`)
  const { public_id: publicId } = (await reponse.json()) as { public_id?: unknown }
  if (typeof publicId !== 'string' || !publicId.startsWith(`${s.dossier}/`)) {
    throw new Error('Cloudinary a renvoyé une photo hors du dossier de la demande')
  }
  return publicId
}
