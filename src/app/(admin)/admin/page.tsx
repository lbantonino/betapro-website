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

  /* Un échec de lecture ne doit jamais emporter la page : le menu et les
     boutons de déconnexion ne dépendent pas de ces lectures. */
  async function lire<T>(nom: string, f: () => Promise<T>): Promise<T | null> {
    try {
      return await f()
    } catch (e) {
      console.error(`Lecture impossible pour l'accueil de l'admin (${nom}).`, e)
      return null
    }
  }
  const [realisations, etat, choix] = await Promise.all([
    lire('réalisations', () => chercherRealisations(espace)),
    // Seul le développeur voit le blocage : le client n'en a pas besoin.
    session.personne.role === 'developpeur' ? lire('accès', () => etatAcces(d)) : Promise.resolve(null),
    lire('photos du site', () => lireChoix(d.stockage)),
  ])
  /* La corbeille ne compte pas : une photo supprimée n'est plus « à Salvatore ». */
  const aGarder = realisations?.filter((p) => !p.corbeilleLe) ?? null
  const surLeSite = aGarder && photosVisibles(aGarder, { demoVisibles: photosDemoAffichees() })
  const images = choix && fusionnerImages(choix)

  return (
    <AccueilAdmin
      prenom={session.personne.prenom}
      role={session.personne.role}
      prenomClient={personnesAutorisees().find((p) => p.role === 'client')?.prenom ?? 'du client'}
      expireLe={session.expireLe}
      nbRealisations={aGarder?.length ?? null}
      nbSurLeSite={surLeSite?.length ?? null}
      vignettesRealisations={trierPhotos(aGarder ?? [])
        .slice(0, 3)
        .map((p) => vignette(p.publicId))}
      vignettesSite={images && [images.heros, images.services, images.grosOeuvre].map((i) => vignette(i.publicId))}
      nbPhotosSite={Object.keys(IMAGES).length}
      clientBloqueDepuis={etat?.clientBloqueDepuis ?? null}
      actions={{ deconnecter: deconnecterAction, couperTout: couperToutAction, rouvrir: rouvrirAccesAction }}
    />
  )
}
