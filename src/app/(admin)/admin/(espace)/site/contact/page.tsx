import { EcranContact } from '@/components/admin/ecrans/EcranContact'
import { dependancesPhotosSite } from '@/lib/admin/dependances'
import { exigerSession } from '@/lib/admin/serveur'
import { lireChoix } from '@/lib/photosSite/choix'

/* L'écran « Contact » de l'admin, lu à neuf. */
export default async function PageEcranContact() {
  await exigerSession()
  return <EcranContact choix={await lireChoix(dependancesPhotosSite().stockage)} />
}
