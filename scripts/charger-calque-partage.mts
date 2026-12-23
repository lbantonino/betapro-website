/* Charge dans Cloudinary les calques des images de partage, un par langue : un
 * filtre noir avec le logo à gauche et une phrase à droite, en 1200 × 630, posé
 * par le site sur la photo du héros (urlImagePartage, src/lib/photos/url.ts).
 *
 *   node --env-file=.env.local scripts/charger-calque-partage.mts
 *
 * Pour changer le logo ou la phrase : remplacer calque-partage-fr.png et
 * calque-partage-nl.png, monter le numéro de CALQUE_PARTAGE ici et
 * dans url.ts, puis relancer. */
import { join } from 'node:path'
import { v2 as cloudinary } from 'cloudinary'

/* Le même nom que CALQUE_PARTAGE, dans src/lib/photos/url.ts. */
const CALQUE_PARTAGE = 'calque-partage-2'

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
})

for (const langue of ['fr', 'nl']) {
  const r = await cloudinary.uploader.upload(join(import.meta.dirname, `calque-partage-${langue}.png`), {
    public_id: `betapro/marque/${CALQUE_PARTAGE}-${langue}`,
    asset_folder: 'betapro/marque',
    overwrite: true,
    invalidate: true,
  })
  console.log(`${r.public_id} : ${r.width} × ${r.height}`)
}
