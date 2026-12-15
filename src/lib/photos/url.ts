/* Les adresses des images, servies et optimisées par Cloudinary : format
   et qualité automatiques, recadrage centré sur le sujet. Le nom du compte
   Cloudinary est public (il figure dans chaque adresse d'image). */
const BASE_TRANSFORMATION = 'f_auto,q_auto,c_fill,g_auto'

export function urlImage(publicId: string, o: { largeur: number; hauteur?: number }): string {
  const taille = `w_${o.largeur}${o.hauteur ? `,h_${o.hauteur}` : ''}`
  return `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/${BASE_TRANSFORMATION},${taille}/${publicId}`
}

export function srcSetImage(publicId: string, largeurs: number[], ratio?: number): string {
  return largeurs
    .map((l) => `${urlImage(publicId, { largeur: l, hauteur: ratio ? Math.round(l / ratio) : undefined })} ${l}w`)
    .join(', ')
}
