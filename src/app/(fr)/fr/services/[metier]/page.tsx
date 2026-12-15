import { notFound } from 'next/navigation'
import { PageSite } from '@/components/PageSite'
import { METIERS, metierDepuisSlug } from '@/content/metiers'
import { photosDuSite } from '@/lib/photos/lister'
import { galerieVisible } from '@/lib/photos/selection'
import { VueMetier } from '@/vues/VueMetier'

export const revalidate = 3600
export const dynamicParams = false

export async function generateStaticParams() {
  return METIERS.map((m) => ({ metier: m.slug.fr }))
}

export default async function Page({ params }: { params: Promise<{ metier: string }> }) {
  const metier = metierDepuisSlug((await params).metier, 'fr')
  if (!metier) notFound()
  const photos = await photosDuSite()
  return (
    <PageSite langue="fr" page="metier" metier={metier} surPhoto galerieVisible={galerieVisible(photos)}>
      <VueMetier langue="fr" metier={metier} photos={photos} />
    </PageSite>
  )
}
