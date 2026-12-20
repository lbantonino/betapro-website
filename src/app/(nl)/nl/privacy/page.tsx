import type { Metadata } from 'next'
import { PageSite } from '@/components/PageSite'
import { metadonnees } from '@/lib/metadonnees'
import { photosDuSite } from '@/lib/photos/lister'
import { galerieVisible } from '@/lib/photos/selection'
import { imagesDuSite } from '@/lib/photosSite/lire'
import { VueLegale } from '@/vues/VueLegale'

export const revalidate = 3600
export async function generateMetadata(): Promise<Metadata> {
  return metadonnees('confidentialite', 'nl', undefined, (await imagesDuSite()).heros)
}

export default async function Page() {
  const [photos, images] = await Promise.all([photosDuSite(), imagesDuSite()])
  return (
    <PageSite langue="nl" page="confidentialite" surPhoto={false} galerieVisible={galerieVisible(photos)} images={images}>
      <VueLegale langue="nl" page="confidentialite" images={images} />
    </PageSite>
  )
}
