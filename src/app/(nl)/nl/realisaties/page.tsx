import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PageSite } from '@/components/PageSite'
import { metadonnees } from '@/lib/metadonnees'
import { photosDuSite } from '@/lib/photos/lister'
import { galerieVisible } from '@/lib/photos/selection'
import { coordonneesDuSite } from '@/lib/coordonnees/lire'
import { imagesDuSite } from '@/lib/photosSite/lire'
import { VueRealisations } from '@/vues/VueRealisations'

export const revalidate = 3600
export async function generateMetadata(): Promise<Metadata> {
  return metadonnees('realisations', 'nl', undefined, (await imagesDuSite()).heros)
}

export default async function Page() {
  const [photos, images, coordonnees] = await Promise.all([photosDuSite(), imagesDuSite(), coordonneesDuSite()])
  if (!galerieVisible(photos)) notFound()
  return (
    <PageSite langue="nl" page="realisations" surPhoto galerieVisible images={images} coordonnees={coordonnees}>
      <VueRealisations langue="nl" photos={photos} images={images} />
    </PageSite>
  )
}
