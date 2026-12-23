import { notFound } from 'next/navigation'
import { EcranService } from '@/components/admin/ecrans/EcranService'
import { dependancesPhotosSite } from '@/lib/admin/dependances'
import { metierDeLAdresse } from '@/lib/admin/ecrans'
import { espaceAdmin } from '@/lib/admin/espace'
import { exigerSession } from '@/lib/admin/serveur'
import { chercherRealisations } from '@/lib/photos/chercher'
import { photosDemoAffichees } from '@/lib/photos/selection'
import { lireChoix } from '@/lib/photosSite/choix'
import { deplacerAction } from '../../../../actions-realisations'

/* Les photos du site, ou null si elles n'ont pas pu être lues : la liste des réalisations reste affichée. */
async function lireChoixOuNull() {
  try {
    return await lireChoix(dependancesPhotosSite().stockage)
  } catch (e) {
    console.error('Les photos du site ne peuvent pas être lues.', e)
    return null
  }
}

/* L'écran d'un service, lu à neuf. Un métier inconnu donne la page 404 de l'admin. */
export default async function PageEcranService({ params }: { params: Promise<{ metier: string }> }) {
  await exigerSession()
  const metier = metierDeLAdresse((await params).metier)
  if (!metier) notFound()
  const [choix, photos] = await Promise.all([lireChoixOuNull(), chercherRealisations(espaceAdmin())])
  return <EcranService metier={metier} choix={choix} photos={photos} deplacer={deplacerAction} demoVisibles={photosDemoAffichees()} />
}
