import { PageSite } from '@/components/PageSite'
import { metadonnees } from '@/lib/metadonnees'
import { photosDuSite } from '@/lib/photos/lister'
import { galerieVisible } from '@/lib/photos/selection'
import { VueServices } from '@/vues/VueServices'

export const revalidate = 3600
export const metadata = metadonnees('services', 'fr')

export default async function Page() {
  const photos = await photosDuSite()
  return (
    <PageSite langue="fr" page="services" surPhoto galerieVisible={galerieVisible(photos)}>
      <VueServices langue="fr" photos={photos} />
    </PageSite>
  )
}
