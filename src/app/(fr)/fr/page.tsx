import { PageSite } from '@/components/PageSite'
import { metadonnees } from '@/lib/metadonnees'
import { photosDuSite } from '@/lib/photos/lister'
import { galerieVisible } from '@/lib/photos/selection'
import { VueAccueil } from '@/vues/VueAccueil'

export const revalidate = 3600
export const metadata = metadonnees('accueil', 'fr')

export default async function Page() {
  const photos = await photosDuSite()
  return (
    <PageSite langue="fr" page="accueil" surPhoto galerieVisible={galerieVisible(photos)}>
      <VueAccueil langue="fr" photos={photos} />
    </PageSite>
  )
}
