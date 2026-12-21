import type { Metadata } from 'next'
import { PageSite } from '@/components/PageSite'
import { metadonnees } from '@/lib/metadonnees'
import { photosDuSite } from '@/lib/photos/lister'
import { galerieVisible } from '@/lib/photos/selection'
import { coordonneesDuSite } from '@/lib/coordonnees/lire'
import { imagesDuSite } from '@/lib/photosSite/lire'
import { VueServices } from '@/vues/VueServices'

export const revalidate = 3600
export async function generateMetadata(): Promise<Metadata> {
  return metadonnees('services', 'nl', undefined, (await imagesDuSite()).heros)
}

export default async function Page() {
  const [photos, images, coordonnees] = await Promise.all([photosDuSite(), imagesDuSite(), coordonneesDuSite()])
  return (
    <PageSite langue="nl" page="services" surPhoto galerieVisible={galerieVisible(photos)} images={images} coordonnees={coordonnees}>
      <VueServices langue="nl" images={images} />
    </PageSite>
  )
}
