import { AccueilAdmin } from '@/components/admin/AccueilAdmin'
import { IMAGES } from '@/content/images'
import { etatAcces } from '@/lib/admin/acces'
import { espaceAdmin } from '@/lib/admin/espace'
import { personnesAutorisees } from '@/lib/admin/personnes'
import { dependancesAcces, exigerSession } from '@/lib/admin/serveur'
import { chercherRealisations } from '@/lib/photos/chercher'
import { photosDemoAffichees, photosVisibles, trierPhotos } from '@/lib/photos/selection'
import { urlImage } from '@/lib/photos/url'
import { fusionnerImages, lireChoix } from '@/lib/photosSite/choix'
import { couperToutAction, deconnecterAction, rouvrirAccesAction } from './actions-acces'

/* L'accueil de l'admin. Toujours lu à neuf : l'admin ne passe jamais par le
   cache du site public. */
const vignette = (publicId: string) => urlImage(publicId, { largeur: 80, hauteur: 80 })

export default async function PageAccueil() {
  const session = await exigerSession()
  const d = dependancesAcces()
  const espace = espaceAdmin()

  const [realisations, etat, choix] = await Promise.all([
    chercherRealisations(espace),
    etatAcces(d),
    lireChoix(d.stockage),
  ])
  /* La corbeille ne compte pas : une photo supprimée n'est plus « à Salvatore ». */
  const aGarder = realisations.filter((p) => !p.corbeilleLe)
  const surLeSite = photosVisibles(aGarder, { demoVisibles: photosDemoAffichees() })
  const images = fusionnerImages(choix)

  return (
    <AccueilAdmin
      prenom={session.personne.prenom}
      role={session.personne.role}
      prenomClient={personnesAutorisees().find((p) => p.role === 'client')?.prenom ?? 'du client'}
      expireLe={session.expireLe}
      nbRealisations={aGarder.length}
      nbSurLeSite={surLeSite.length}
      vignettesRealisations={trierPhotos(aGarder)
        .slice(0, 3)
        .map((p) => vignette(p.publicId))}
      vignettesSite={[images.heros, images.services, images.grosOeuvre].map((i) => vignette(i.publicId))}
      nbPhotosSite={Object.keys(IMAGES).length}
      clientBloqueDepuis={etat.clientBloqueDepuis}
      actions={{ deconnecter: deconnecterAction, couperTout: couperToutAction, rouvrir: rouvrirAccesAction }}
    />
  )
}
