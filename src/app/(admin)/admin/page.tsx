import { AccueilAdmin } from '@/components/admin/AccueilAdmin'
import type { CleImage } from '@/content/images'
import { etatAcces } from '@/lib/admin/acces'
import { espaceAdmin } from '@/lib/admin/espace'
import { personnesAutorisees } from '@/lib/admin/personnes'
import { dependancesAcces, exigerSession } from '@/lib/admin/serveur'
import { chercherRealisations } from '@/lib/photos/chercher'
import { galerieAffichee, photosDemoAffichees, photosVisibles, trierPhotos } from '@/lib/photos/selection'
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
  const galerie = aGarder && trierPhotos(aGarder.filter((p) => p.surRealisations))
  /* « Sur le site » : ce que la page Réalisations montre vraiment (rien sous 4 photos). */
  const surLeSite = aGarder && galerieAffichee(photosVisibles(aGarder, { demoVisibles: photosDemoAffichees() }))
  const images = choix && fusionnerImages(choix)
  const vignettes = (cles: CleImage[]) => (images ? cles.map((c) => vignette(images[c].publicId)) : [])

  return (
    <AccueilAdmin
      prenom={session.personne.prenom}
      role={session.personne.role}
      prenomClient={personnesAutorisees().find((p) => p.role === 'client')?.prenom ?? 'du client'}
      expireLe={session.expireLe}
      galerie={
        galerie && surLeSite && { nb: galerie.length, surLeSite: surLeSite.length, vignettes: galerie.slice(0, 3).map((p) => vignette(p.publicId)) }
      }
      vignettesSite={
        images && {
          accueil: vignettes(['heros', 'herosRenover', 'herosFinir']),
          services: vignettes(['grosOeuvre', 'toiture', 'carrelage']),
          contact: vignettes(['contact', 'rappel']),
        }
      }
      nbCorbeille={realisations?.filter((p) => p.corbeilleLe).length ?? 0}
      clientBloqueDepuis={etat?.clientBloqueDepuis ?? null}
      actions={{ deconnecter: deconnecterAction, couperTout: couperToutAction, rouvrir: rouvrirAccesAction }}
    />
  )
}
