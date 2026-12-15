import type { MetadataRoute } from 'next'
import { METIERS, type MetierId } from '@/content/metiers'
import { LANGUES } from '@/lib/i18n'
import { adressesParLangue } from '@/lib/metadonnees'
import { photosDuSite } from '@/lib/photos/lister'
import { galerieVisible } from '@/lib/photos/selection'
import { chemin, type PageCle } from '@/lib/routes'
import { urlSite } from '@/lib/site'

export const revalidate = 3600

/* Le plan du site : chaque page dans les deux langues, avec son
   équivalent dans l'autre. Réalisations n'y entre qu'avec la galerie. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const galerie = galerieVisible(await photosDuSite())
  const pages: { page: PageCle; metier?: MetierId }[] = [
    { page: 'accueil' },
    { page: 'services' },
    ...METIERS.map((m) => ({ page: 'metier' as const, metier: m.id })),
    ...(galerie ? [{ page: 'realisations' as const }] : []),
    { page: 'aPropos' },
    { page: 'contact' },
    { page: 'mentions' },
    { page: 'confidentialite' },
  ]
  return pages.flatMap(({ page, metier }) =>
    LANGUES.map((langue) => ({
      url: `${urlSite()}${chemin(page, langue, metier)}`,
      alternates: { languages: adressesParLangue(page, metier) },
    })),
  )
}
