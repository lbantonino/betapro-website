import { CorbeilleRealisations } from '@/components/admin/CorbeilleRealisations'
import { EnteteAdmin } from '@/components/admin/EnteteAdmin'
import { classeEcran } from '@/components/admin/gabarits'
import { retourVers } from '@/lib/admin/ecrans'
import { espaceAdmin } from '@/lib/admin/espace'
import { exigerSession } from '@/lib/admin/serveur'
import { chercherRealisations } from '@/lib/photos/chercher'
import { lireChoix } from '@/lib/photosSite/choix'
import { publicIdsUtilises } from '@/lib/photosSite/emplacements'
import { stockageParDefaut } from '@/lib/stockage'
import { restaurerAction } from '../../actions-realisations'

/* Les réalisations supprimées, lues à neuf à chaque visite. La phrase des 30 jours est sous la liste. */
export default async function PageCorbeille() {
  await exigerSession()
  const espace = espaceAdmin()
  const photos = await chercherRealisations(espace)
  /* Les photos qu'un emplacement du site utilise encore, lues à l'instant ; une lecture qui échoue n'en garde aucune. */
  let gardees: string[] = []
  try {
    gardees = [...publicIdsUtilises(await lireChoix(stockageParDefaut(espace.magasin)))]
  } catch (e) {
    console.error('Les photos du site ne peuvent pas être lues.', e)
  }

  return (
    <div className={classeEcran}>
      <EnteteAdmin retour={retourVers('menu', 'menu')} />
      <main className="flex flex-col gap-[26px] px-5 pt-6 pb-9 lg:gap-10 lg:p-0">
        <h1 className="titre m-0 text-[34px] leading-[1.05] lg:text-[44px]">Corbeille</h1>
        <CorbeilleRealisations photos={photos} restaurer={restaurerAction} maintenant={new Date()} gardees={gardees} />
      </main>
    </div>
  )
}
