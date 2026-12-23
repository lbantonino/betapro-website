import { notFound } from 'next/navigation'
import { FicheRealisation } from '@/components/admin/FicheRealisation'
import { dependancesTraduction } from '@/lib/admin/dependances'
import { ecranDuService, retourVers } from '@/lib/admin/ecrans'
import { espaceAdmin } from '@/lib/admin/espace'
import { exigerSession } from '@/lib/admin/serveur'
import { traductionEpuisee } from '@/lib/admin/traduction'
import { chercherRealisations } from '@/lib/photos/chercher'
import { photosDemoAffichees } from '@/lib/photos/selection'
import { lireChoix } from '@/lib/photosSite/choix'
import { EMPLACEMENTS, emplacementsDe, publicIdsUtilises } from '@/lib/photosSite/emplacements'
import { stockageParDefaut } from '@/lib/stockage'
import { changerPublicationAction, corbeilleAction, modifierAction, restaurerAction } from '../../../actions-realisations'

/* La fiche d'une réalisation. Un nom inconnu donne la page 404 ; une photo à la
   corbeille montre l'écran de la corbeille, avec « Restaurer ». ?retour= dit vers
   quel écran revenir : par défaut la galerie, ou la page du service si la photo
   n'est pas dans la galerie. */
export default async function PageFiche({
  params,
  searchParams,
}: {
  params: Promise<{ nom: string }>
  searchParams: Promise<{ retour?: string | string[] }>
}) {
  await exigerSession()
  const { nom } = await params
  const espace = espaceAdmin()
  const photo = (await chercherRealisations(espace)).find((p) => p.publicId === `${espace.dossierRealisations}/${nom}`)
  if (!photo) notFound()
  const retour = retourVers((await searchParams).retour, photo.surRealisations ? 'realisations' : ecranDuService(photo.metier))
  /* Les emplacements du site qui utilisent cette photo, lus à l'instant ; une lecture qui échoue n'en montre aucun. */
  let fondDe: string[] = []
  let gardee = false
  try {
    const choix = await lireChoix(stockageParDefaut(espace.magasin))
    fondDe = emplacementsDe(photo.publicId, choix).map((c) => EMPLACEMENTS[c].nom)
    gardee = publicIdsUtilises(choix).has(photo.publicId)
  } catch (e) {
    console.error('Les photos du site ne peuvent pas être lues.', e)
  }
  return (
    <FicheRealisation
      retour={retour}
      photo={photo}
      nom={nom}
      traductionEpuisee={await traductionEpuisee(dependancesTraduction())}
      actions={{ modifier: modifierAction, changerPublication: changerPublicationAction, corbeille: corbeilleAction, restaurer: restaurerAction }}
      demoVisibles={photosDemoAffichees()}
      maintenant={new Date()}
      fondDe={fondDe}
      gardee={gardee}
    />
  )
}
