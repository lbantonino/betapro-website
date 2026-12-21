import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PageSite } from '@/components/PageSite'
import { METIERS, metierDepuisSlug } from '@/content/metiers'
import { metadonnees } from '@/lib/metadonnees'
import { photosDuSite } from '@/lib/photos/lister'
import { galerieVisible } from '@/lib/photos/selection'
import { coordonneesDuSite } from '@/lib/coordonnees/lire'
import { imagesDuSite } from '@/lib/photosSite/lire'
import { VueMetier } from '@/vues/VueMetier'

export const revalidate = 3600
export const dynamicParams = false

export async function generateStaticParams() {
  return METIERS.map((m) => ({ metier: m.slug.fr }))
}

export async function generateMetadata({ params }: { params: Promise<{ metier: string }> }): Promise<Metadata> {
  const metier = metierDepuisSlug((await params).metier, 'fr')
  return metier ? metadonnees('metier', 'fr', metier, (await imagesDuSite()).heros) : {}
}

export default async function Page({ params }: { params: Promise<{ metier: string }> }) {
  const metier = metierDepuisSlug((await params).metier, 'fr')
  if (!metier) notFound()
  const [photos, images, coordonnees] = await Promise.all([photosDuSite(), imagesDuSite(), coordonneesDuSite()])
  return (
    <PageSite langue="fr" page="metier" metier={metier} surPhoto galerieVisible={galerieVisible(photos)} images={images} coordonnees={coordonnees}>
      <VueMetier langue="fr" metier={metier} photos={photos} images={images} coordonnees={coordonnees} />
    </PageSite>
  )
}
