import { notFound } from 'next/navigation'
import { FichePhotoSite } from '@/components/admin/FichePhotoSite'
import { dependancesPhotosSite } from '@/lib/admin/dependances'
import { exigerSession } from '@/lib/admin/serveur'
import { estCleImage, lireChoix } from '@/lib/photosSite/choix'
import { revenirAction, texteAltAction } from '../../actions-photos'

/* La fiche d'une photo fixe. Une clé inconnue donne la page 404. */
export default async function PageFichePhoto({ params }: { params: Promise<{ cle: string }> }) {
  await exigerSession()
  const { cle } = await params
  if (!estCleImage(cle)) notFound()
  const choix = (await lireChoix(dependancesPhotosSite().stockage))[cle] ?? null
  return <FichePhotoSite cle={cle} choix={choix} actions={{ revenir: revenirAction, texteAlt: texteAltAction }} />
}
