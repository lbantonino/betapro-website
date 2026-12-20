/* Réduction des photos dans le navigateur, avant l'envoi : une photo de
   téléphone fait souvent 12 Mpx et 5 Mo ou plus, inutile pour le site. */
export const MAX_COTE = 3000
export const QUALITE = 0.85
export const LIMITE_OCTETS = 10 * 1024 * 1024

/* Ramène le grand côté à `max` en gardant les proportions. N'agrandit jamais. */
export function dimensionsReduites(
  largeur: number,
  hauteur: number,
  max: number = MAX_COTE,
): { largeur: number; hauteur: number } {
  const grand = Math.max(largeur, hauteur)
  if (grand <= max) return { largeur, hauteur }
  const echelle = max / grand
  return { largeur: Math.round(largeur * echelle), hauteur: Math.round(hauteur * echelle) }
}

/* Ce qu'on envoie : la version réduite si le navigateur a pu lire la photo
   et qu'elle passe sous la limite ; sinon l'originale si elle passe, sinon
   un refus clair. Jamais d'écran bloqué pour une photo illisible. */
export function planEnvoi(o: {
  taille: number
  decodable: boolean
  tailleReduite?: number
}): 'reduite' | 'originale' | 'trop_lourde' {
  if (o.decodable && o.tailleReduite !== undefined) {
    return o.tailleReduite <= LIMITE_OCTETS ? 'reduite' : 'trop_lourde'
  }
  return o.taille <= LIMITE_OCTETS ? 'originale' : 'trop_lourde'
}

type Reduite = { etat: 'pret'; envoi: Blob; largeurOrigine: number | null } | { etat: 'trop_lourde' }

/* Lit la photo, la redessine à la taille voulue et la ré-encode en JPEG.
   Ce ré-encodage retire aussi les métadonnées, dont la position GPS des
   photos de téléphone. L'orientation EXIF est appliquée au décodage
   (comportement par défaut de createImageBitmap). */
export async function reduirePhoto(fichier: File): Promise<Reduite> {
  let largeurOrigine: number | null = null
  let reduite: Blob | null = null
  try {
    if (typeof createImageBitmap === 'function') {
      const image = await createImageBitmap(fichier)
      try {
        largeurOrigine = image.width
        const { largeur, hauteur } = dimensionsReduites(image.width, image.height)
        const toile = document.createElement('canvas')
        toile.width = largeur
        toile.height = hauteur
        toile.getContext('2d')?.drawImage(image, 0, 0, largeur, hauteur)
        reduite = await new Promise<Blob | null>((resoudre) => toile.toBlob(resoudre, 'image/jpeg', QUALITE))
      } finally {
        image.close()
      }
    }
  } catch {
    /* Format que le navigateur ne sait pas lire (HEIC sur Android, fichier abîmé). */
    reduite = null
  }
  if (!reduite) largeurOrigine = null
  const plan = planEnvoi({
    taille: fichier.size,
    decodable: reduite !== null,
    tailleReduite: reduite?.size,
  })
  if (plan === 'trop_lourde') return { etat: 'trop_lourde' }
  if (plan === 'reduite' && reduite) return { etat: 'pret', envoi: reduite, largeurOrigine }
  return { etat: 'pret', envoi: fichier, largeurOrigine: null }
}
