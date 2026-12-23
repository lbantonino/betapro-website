import { EcranAccueil } from '@/components/admin/ecrans/EcranAccueil'
import { dependancesPhotosSite } from '@/lib/admin/dependances'
import { espaceAdmin } from '@/lib/admin/espace'
import { exigerSession } from '@/lib/admin/serveur'
import { chercherRealisations } from '@/lib/photos/chercher'
import type { Photo } from '@/lib/photos/types'
import { lireChoix } from '@/lib/photosSite/choix'

/* L'écran « Accueil » de l'admin, lu à neuf à chaque visite. Les réalisations ne
   servent qu'au compte de la mosaïque : une lecture qui échoue ne bloque pas l'écran. */
export default async function PageEcranAccueil() {
  await exigerSession()
  const choix = await lireChoix(dependancesPhotosSite().stockage)
  let photos: Photo[] | null = null
  try {
    photos = await chercherRealisations(espaceAdmin())
  } catch (e) {
    console.error("Les réalisations ne peuvent pas être lues pour l'écran Accueil.", e)
  }
  return <EcranAccueil choix={choix} photos={photos} />
}
