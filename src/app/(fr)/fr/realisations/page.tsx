import { notFound } from 'next/navigation'
import { PageSite } from '@/components/PageSite'
import { metadonnees } from '@/lib/metadonnees'
import { photosDuSite } from '@/lib/photos/lister'
import { galerieVisible } from '@/lib/photos/selection'
import { VueRealisations } from '@/vues/VueRealisations'

export const revalidate = 3600
export const metadata = metadonnees('realisations', 'fr')

export default async function Page() {
  const photos = await photosDuSite()
  if (!galerieVisible(photos)) notFound()
  return (
    <PageSite langue="fr" page="realisations" surPhoto={false} galerieVisible>
      <VueRealisations langue="fr" photos={photos} />
    </PageSite>
  )
}
