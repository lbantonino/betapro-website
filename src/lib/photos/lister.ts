import { unstable_cache } from 'next/cache'
import { cloudinary, configurer } from './cloudinary'
import { depuisRessource, photosDemoAffichees, photosVisibles } from './selection'
import type { Photo } from './types'

/* Les réalisations portent l'étiquette « realisation » : la recherche par
   étiquette marche quel que soit le mode de dossiers du compte Cloudinary. */
async function chercherPhotos(): Promise<Photo[]> {
  if (!configurer()) {
    console.warn("Cloudinary n'est pas configuré : aucune réalisation affichée.")
    return []
  }
  const resultat = await cloudinary.search
    .expression('resource_type:image AND tags=realisation')
    .with_field('context')
    .with_field('tags')
    .max_results(500)
    .execute()
  return (resultat.resources as Parameters<typeof depuisRessource>[0][])
    .map(depuisRessource)
    .filter((p): p is Photo => p !== null)
}

/* Mises en cache une heure, avec l'étiquette « photos » pour pouvoir les
   rafraîchir depuis l'admin. Une erreur de Cloudinary n'est pas mise en
   cache : la page s'affiche sans réalisations et réessaie au prochain tour. */
const photosEnCache = unstable_cache(chercherPhotos, ['photos'], { tags: ['photos'], revalidate: 3600 })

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
