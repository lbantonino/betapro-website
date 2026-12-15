import { PageSite } from '@/components/PageSite'
import { metadonnees } from '@/lib/metadonnees'
import { photosDuSite } from '@/lib/photos/lister'
import { galerieVisible } from '@/lib/photos/selection'
import { VueAccueil } from '@/vues/VueAccueil'

export const revalidate = 3600
export const metadata = metadonnees('accueil', 'nl')

export default async function Page() {
  const photos = await photosDuSite()
  return (
    <PageSite langue="nl" page="accueil" surPhoto galerieVisible={galerieVisible(photos)}>
      <VueAccueil langue="nl" photos={photos} />
    </PageSite>
  )
}
