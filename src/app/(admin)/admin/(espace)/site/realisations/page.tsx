import { EcranRealisations } from '@/components/admin/ecrans/EcranRealisations'
import { estMetier } from '@/content/metiers'
import { dependancesPhotosSite } from '@/lib/admin/dependances'
import { espaceAdmin } from '@/lib/admin/espace'
import { exigerSession } from '@/lib/admin/serveur'
import { chercherRealisations } from '@/lib/photos/chercher'
import { photosDemoAffichees } from '@/lib/photos/selection'
import { lireChoix } from '@/lib/photosSite/choix'
import { deplacerAction } from '../../../actions-realisations'

/* Les photos du site, ou null si elles n'ont pas pu être lues : la liste des réalisations reste affichée. */
async function lireChoixOuNull() {
  try {
    return await lireChoix(dependancesPhotosSite().stockage)
  } catch (e) {
    console.error('Les photos du site ne peuvent pas être lues.', e)
    return null
  }
}

/* L'écran « Réalisations » de l'admin, lu à neuf ; le filtre est dans l'adresse (?metier=…). */
export default async function PageEcranRealisations({ searchParams }: { searchParams: Promise<{ metier?: string | string[] }> }) {
  await exigerSession()
  const { metier } = await searchParams
  const filtre = typeof metier === 'string' && estMetier(metier) ? metier : null
  const [choix, photos] = await Promise.all([lireChoixOuNull(), chercherRealisations(espaceAdmin())])
  return <EcranRealisations choix={choix} photos={photos} filtre={filtre} deplacer={deplacerAction} demoVisibles={photosDemoAffichees()} />
}
