import { unstable_cache } from 'next/cache'
import { espaceAdmin } from '../admin/espace'
import { chercherRealisations } from './chercher'
import { photosDemoAffichees, photosVisibles } from './selection'
import type { Photo } from './types'

/* Mises en cache une heure, avec l'étiquette « photos » pour pouvoir les
   rafraîchir depuis l'admin. Une erreur de Cloudinary n'est pas mise en
   cache : la page s'affiche sans réalisations et réessaie au prochain tour. */
const photosEnCache = unstable_cache(() => chercherRealisations(espaceAdmin()), ['photos'], {
  tags: ['photos'],
  revalidate: 3600,
})

export async function listerPhotos(): Promise<Photo[]> {
  try {
    return await photosEnCache()
  } catch (e) {
    console.warn('Cloudinary ne répond pas : aucune réalisation affichée.', e)
    return []
  }
}

/** Les photos que le site montre : publiées, triées, avec ou sans les démos. */
export async function photosDuSite(): Promise<Photo[]> {
  return photosVisibles(await listerPhotos(), { demoVisibles: photosDemoAffichees() })
}
