import { PageSite } from '@/components/PageSite'
import { metadonnees } from '@/lib/metadonnees'
import { photosDuSite } from '@/lib/photos/lister'
import { galerieVisible } from '@/lib/photos/selection'
import { VueLegale } from '@/vues/VueLegale'

export const revalidate = 3600
export const metadata = metadonnees('confidentialite', 'nl')

export default async function Page() {
  const photos = await photosDuSite()
  return (
    <PageSite langue="nl" page="confidentialite" surPhoto={false} galerieVisible={galerieVisible(photos)}>
      <VueLegale langue="nl" page="confidentialite" />
    </PageSite>
  )
}
