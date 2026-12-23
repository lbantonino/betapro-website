import { espaceAdmin, type Espace } from '../admin/espace'
import { cloudinary, configurer } from './cloudinary'
import { depuisRessource } from './selection'
import type { Photo } from './types'

type Ressource = Parameters<typeof depuisRessource>[0]

/* Cette lecture n'importe rien de Next : l'entretien mensuel (fonction
   planifiée, hors de Next) s'en sert aussi. La mise en cache est dans lister.ts.

   Les réalisations de l'espace portent son étiquette (« realisation » en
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
