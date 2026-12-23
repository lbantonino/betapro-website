import { EcranServices } from '@/components/admin/ecrans/EcranServices'
import { dependancesPhotosSite } from '@/lib/admin/dependances'
import { espaceAdmin } from '@/lib/admin/espace'
import { exigerSession } from '@/lib/admin/serveur'
import { chercherRealisations } from '@/lib/photos/chercher'
import { photosDemoAffichees } from '@/lib/photos/selection'
import type { Photo } from '@/lib/photos/types'
import { lireChoix } from '@/lib/photosSite/choix'

/* L'écran « Services » de l'admin, lu à neuf. Les réalisations ne servent qu'aux
   comptes : une lecture qui échoue ne bloque pas l'écran. */
export default async function PageEcranServices() {
  await exigerSession()
  const choix = await lireChoix(dependancesPhotosSite().stockage)
  let photos: Photo[] | null = null
  try {
    photos = await chercherRealisations(espaceAdmin())
  } catch (e) {
    console.error("Les réalisations ne peuvent pas être lues pour l'écran Services.", e)
  }
  return <EcranServices choix={choix} photos={photos} demoVisibles={photosDemoAffichees()} />
}
