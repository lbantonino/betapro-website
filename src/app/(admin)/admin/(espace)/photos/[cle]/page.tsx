import { notFound } from 'next/navigation'
import { FichePhotoSite } from '@/components/admin/FichePhotoSite'
import { dependancesPhotosSite } from '@/lib/admin/dependances'
import { ecranPrincipal, retourVers } from '@/lib/admin/ecrans'
import { exigerSession } from '@/lib/admin/serveur'
import { estCleImage, lireChoix } from '@/lib/photosSite/choix'
import { revenirAction, texteAltAction } from '../../../actions-photos'

/* La fiche d'une photo fixe. Une clé inconnue donne la page 404 ; ?retour= dit
   vers quel écran revenir (par défaut, le premier qui montre la photo). */
export default async function PageFichePhoto({
  params,
  searchParams,
}: {
  params: Promise<{ cle: string }>
  searchParams: Promise<{ retour?: string | string[] }>
}) {
  await exigerSession()
  const { cle } = await params
  if (!estCleImage(cle)) notFound()
  const retour = retourVers((await searchParams).retour, ecranPrincipal(cle))
  const choix = (await lireChoix(dependancesPhotosSite().stockage))[cle] ?? null
  return <FichePhotoSite cle={cle} choix={choix} retour={retour} actions={{ revenir: revenirAction, texteAlt: texteAltAction }} />
}
