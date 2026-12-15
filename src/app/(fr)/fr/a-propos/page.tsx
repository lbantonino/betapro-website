import { PageSite } from '@/components/PageSite'
import { metadonnees } from '@/lib/metadonnees'
import { photosDuSite } from '@/lib/photos/lister'
import { galerieVisible } from '@/lib/photos/selection'
import { VueAPropos } from '@/vues/VueAPropos'

export const revalidate = 3600
export const metadata = metadonnees('aPropos', 'fr')

export default async function Page() {
  const photos = await photosDuSite()
  return (
    <PageSite langue="fr" page="aPropos" surPhoto galerieVisible={galerieVisible(photos)}>
      <VueAPropos langue="fr" />
    </PageSite>
  )
}
