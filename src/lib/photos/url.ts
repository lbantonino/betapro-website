/* Les adresses des images, servies et optimisées par Cloudinary : format
   et qualité automatiques, recadrage centré sur le sujet. Le nom du compte
   Cloudinary est public (il figure dans chaque adresse d'image). */
const BASE_TRANSFORMATION = 'f_auto,q_auto'
const RECADRAGE = 'c_fill,g_auto'

/* sansRecadrage : la photo garde ses proportions, c'est le navigateur qui la
   recadre (object-position). */
export function urlImage(
  publicId: string,
  o: { largeur: number; hauteur?: number; sansRecadrage?: boolean },
): string {
  const taille = `w_${o.largeur}${o.hauteur ? `,h_${o.hauteur}` : ''}`
  const base = o.sansRecadrage ? BASE_TRANSFORMATION : `${BASE_TRANSFORMATION},${RECADRAGE}`
  return `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/${base},${taille}/${publicId}`
}

/* L'image des partages (WhatsApp, Facebook, etc.), en 1200 × 630 : la photo,
   puis par-dessus le calque « betapro/marque/calque-partage », un voile sombre
   avec le logo au centre (scripts/charger-calque-partage.mts). En JPEG, le
   format que toutes les messageries lisent. */
export function urlImagePartage(publicId: string): string {
  return `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/${RECADRAGE},w_1200,h_630/l_betapro:marque:calque-partage/fl_layer_apply,g_center/f_jpg,q_auto/${publicId}`
}

/* facteur : la photo demandée est plus large que la largeur annoncée au
   navigateur (photo entière recadrée par le navigateur dans une case plus
   étroite qu'elle, voir Photo). */
export function srcSetImage(publicId: string, largeurs: number[], ratio?: number, sansRecadrage = false, facteur = 1): string {
  return largeurs
    .map(
      (l) =>
        `${urlImage(publicId, { largeur: Math.round(l * facteur), hauteur: ratio ? Math.round(l / ratio) : undefined, sansRecadrage })} ${l}w`,
    )
    .join(', ')
}
