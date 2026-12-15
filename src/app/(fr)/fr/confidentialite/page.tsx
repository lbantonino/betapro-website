import { PageSite } from '@/components/PageSite'
import { metadonnees } from '@/lib/metadonnees'
import { photosDuSite } from '@/lib/photos/lister'
import { galerieVisible } from '@/lib/photos/selection'
import { VueLegale } from '@/vues/VueLegale'

export const revalidate = 3600
export const metadata = metadonnees('confidentialite', 'fr')

export default async function Page() {
  const photos = await photosDuSite()
  return (
    <PageSite langue="fr" page="confidentialite" surPhoto={false} galerieVisible={galerieVisible(photos)}>
      <VueLegale langue="fr" page="confidentialite" />
    </PageSite>
  )
}
