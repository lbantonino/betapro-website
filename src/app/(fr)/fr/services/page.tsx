import { PageSite } from '@/components/PageSite'
import { photosDuSite } from '@/lib/photos/lister'
import { galerieVisible } from '@/lib/photos/selection'
import { VueServices } from '@/vues/VueServices'

export const revalidate = 3600

export default async function Page() {
  const photos = await photosDuSite()
  return (
    <PageSite langue="fr" page="services" surPhoto galerieVisible={galerieVisible(photos)}>
      <VueServices langue="fr" photos={photos} />
    </PageSite>
  )
}
