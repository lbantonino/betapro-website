import { notFound } from 'next/navigation'
import { FicheRealisation } from '@/components/admin/FicheRealisation'
import { dependancesTraduction } from '@/lib/admin/dependances'
import { espaceAdmin } from '@/lib/admin/espace'
import { exigerSession } from '@/lib/admin/serveur'
import { traductionEpuisee } from '@/lib/admin/traduction'
import { chercherRealisations } from '@/lib/photos/chercher'
import { photosDemoAffichees } from '@/lib/photos/selection'
import { changerPublicationAction, corbeilleAction, modifierAction, restaurerAction } from '../../actions-realisations'

/* La fiche d'une réalisation. Un nom inconnu donne la page 404 ; une photo à la
   corbeille montre l'écran de la corbeille, avec « Restaurer ». */
export default async function PageFiche({ params }: { params: Promise<{ nom: string }> }) {
  await exigerSession()
  const { nom } = await params
  const espace = espaceAdmin()
  const photo = (await chercherRealisations(espace)).find((p) => p.publicId === `${espace.dossierRealisations}/${nom}`)
  if (!photo) notFound()
  return (
    <FicheRealisation
      photo={photo}
      nom={nom}
      traductionEpuisee={await traductionEpuisee(dependancesTraduction())}
      actions={{ modifier: modifierAction, changerPublication: changerPublicationAction, corbeille: corbeilleAction, restaurer: restaurerAction }}
      demoVisibles={photosDemoAffichees()}
      maintenant={new Date()}
    />
  )
}
