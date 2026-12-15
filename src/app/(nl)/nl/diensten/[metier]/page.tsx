import { notFound } from 'next/navigation'
import { PageSite } from '@/components/PageSite'
import { METIERS, metierDepuisSlug } from '@/content/metiers'
import { metadonnees } from '@/lib/metadonnees'
import { photosDuSite } from '@/lib/photos/lister'
import { galerieVisible } from '@/lib/photos/selection'
import { VueMetier } from '@/vues/VueMetier'

export const revalidate = 3600
export const dynamicParams = false

export async function generateStaticParams() {
  return METIERS.map((m) => ({ metier: m.slug.nl }))
}

export async function generateMetadata({ params }: { params: Promise<{ metier: string }> }) {
  const metier = metierDepuisSlug((await params).metier, 'nl')
  return metier ? metadonnees('metier', 'nl', metier) : {}
}

export default async function Page({ params }: { params: Promise<{ metier: string }> }) {
  const metier = metierDepuisSlug((await params).metier, 'nl')
  if (!metier) notFound()
  const photos = await photosDuSite()
  return (
    <PageSite langue="nl" page="metier" metier={metier} surPhoto galerieVisible={galerieVisible(photos)}>
      <VueMetier langue="nl" metier={metier} photos={photos} />
    </PageSite>
  )
}
