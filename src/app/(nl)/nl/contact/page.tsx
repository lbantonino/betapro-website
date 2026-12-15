import { PageSite } from '@/components/PageSite'
import { metadonnees } from '@/lib/metadonnees'
import { photosDuSite } from '@/lib/photos/lister'
import { galerieVisible } from '@/lib/photos/selection'
import { VueContact } from '@/vues/VueContact'

export const revalidate = 3600
export const metadata = metadonnees('contact', 'nl')

export default async function Page() {
  const photos = await photosDuSite()
  return (
    <PageSite langue="nl" page="contact" surPhoto galerieVisible={galerieVisible(photos)}>
      <VueContact langue="nl" />
    </PageSite>
  )
}
