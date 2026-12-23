/* Charge dans Cloudinary le calque des images de partage : un voile sombre avec
 * le logo au centre, en 1200 × 630, posé par le site sur la photo du héros
 * (urlImagePartage, src/lib/photos/url.ts).
 *
 *   node --env-file=.env.local scripts/charger-calque-partage.mts
 *
 * À relancer quand le logo change, après avoir remplacé calque-partage.png. */
import { join } from 'node:path'
import { v2 as cloudinary } from 'cloudinary'

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

const r = await cloudinary.uploader.upload(join(import.meta.dirname, 'calque-partage.png'), {
  public_id: 'betapro/marque/calque-partage',
  asset_folder: 'betapro/marque',
  overwrite: true,
  invalidate: true,
})
console.log(`${r.public_id} : ${r.width} × ${r.height}`)
