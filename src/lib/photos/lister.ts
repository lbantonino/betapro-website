import { unstable_cache } from 'next/cache'
import { espaceAdmin, type Espace } from '../admin/espace'
import { cloudinary, configurer } from './cloudinary'
import { depuisRessource, photosDemoAffichees, photosVisibles } from './selection'
import type { Photo } from './types'

type Ressource = Parameters<typeof depuisRessource>[0]

/* Les réalisations de l'espace portent son étiquette (« realisation » en
   production) : la lecture par étiquette marche quel que soit le mode de
   dossiers du compte Cloudinary. On passe par l'API d'administration, à jour
   tout de suite : l'API de recherche peut rendre l'ancien état un moment
   après une publication. Sans cache : c'est ce que lit l'admin. */
export async function chercherRealisations(espace: Espace = espaceAdmin()): Promise<Photo[]> {
  if (!configurer()) {
    console.warn("Cloudinary n'est pas configuré : aucune réalisation affichée.")
    return []
  }
  const ressources: Ressource[] = []
  let suite: string | undefined
  do {
    const page = (await cloudinary.api.resources_by_tag(espace.etiquetteRealisation, {
      context: true,
      tags: true,
      max_results: 500,
      ...(suite ? { next_cursor: suite } : {}),
    })) as { resources: Ressource[]; next_cursor?: string }
    ressources.push(...page.resources)
    suite = page.next_cursor
  } while (suite)
  return ressources.map(depuisRessource).filter((p): p is Photo => p !== null)
}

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
