import type { Metadata } from 'next'
import { PageSite } from '@/components/PageSite'
import { metadonnees } from '@/lib/metadonnees'
import { photosDuSite } from '@/lib/photos/lister'
import { galerieVisible } from '@/lib/photos/selection'
import { imagesDuSite } from '@/lib/photosSite/lire'
import { VueAccueil } from '@/vues/VueAccueil'

export const revalidate = 3600
export async function generateMetadata(): Promise<Metadata> {
  return metadonnees('accueil', 'nl', undefined, (await imagesDuSite()).heros)
}

export default async function Page() {
  const [photos, images] = await Promise.all([photosDuSite(), imagesDuSite()])
  return (
    <PageSite langue="nl" page="accueil" surPhoto galerieVisible={galerieVisible(photos)} images={images}>
      <VueAccueil langue="nl" photos={photos} images={images} />
    </PageSite>
  )
}
