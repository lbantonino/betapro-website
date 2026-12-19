import { unstable_cache } from 'next/cache'
import { IMAGES } from '@/content/images'
import { espaceAdmin } from '../admin/espace'
import { stockageParDefaut } from '../stockage'
import { fusionnerImages, lireChoix, type ImagesSite } from './choix'

/* Les photos fixes du site : les choix du client posés sur IMAGES. Mises en
   cache une heure, avec l'étiquette « photos-site » pour les rafraîchir
   depuis l'admin. Un échec de lecture n'est pas mis en cache. */
const imagesEnCache = unstable_cache(
  async () => fusionnerImages(await lireChoix(stockageParDefaut(espaceAdmin().magasin))),
  ['photos-site'],
  { tags: ['photos-site'], revalidate: 3600 },
)

/* Jamais d'erreur vers la page : sans les choix, le site garde ses photos par défaut. */
export async function imagesDuSite(): Promise<ImagesSite> {
  try {
    return await imagesEnCache()
  } catch (e) {
    console.warn('Les photos choisies ne sont pas lisibles : photos par défaut.', e)
    return IMAGES
  }
}
