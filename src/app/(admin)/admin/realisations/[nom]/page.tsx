import { notFound } from 'next/navigation'
import { FicheRealisation } from '@/components/admin/FicheRealisation'
import { dependancesTraduction } from '@/lib/admin/dependances'
import { espaceAdmin } from '@/lib/admin/espace'
import { exigerSession } from '@/lib/admin/serveur'
import { traductionEpuisee } from '@/lib/admin/traduction'
import { chercherRealisations } from '@/lib/photos/chercher'
import { changerPublicationAction, corbeilleAction, modifierAction, restaurerAction } from '../../actions-realisations'

/* La fiche d'une réalisation. Un nom inconnu, ou une photo à la corbeille,
   donne la page 404. */
export default async function PageFiche({ params }: { params: Promise<{ nom: string }> }) {
  await exigerSession()
  const { nom } = await params
  const espace = espaceAdmin()
  const photo = (await chercherRealisations(espace)).find((p) => p.publicId === `${espace.dossierRealisations}/${nom}` && !p.corbeilleLe)
  if (!photo) notFound()
  return (
    <FicheRealisation
      photo={photo}
      nom={nom}
      traductionEpuisee={await traductionEpuisee(dependancesTraduction())}
      actions={{ modifier: modifierAction, changerPublication: changerPublicationAction, corbeille: corbeilleAction, restaurer: restaurerAction }}
    />
  )
}
