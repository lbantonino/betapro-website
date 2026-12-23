import type { CleImage } from '@/content/images'
import type { MetierId } from '@/content/metiers'
import { retourVers } from '@/lib/admin/ecrans'
import { MINIMUM_GALERIE, type ListeOrdre } from '@/lib/photos/selection'
import type { Photo } from '@/lib/photos/types'
import type { ChoixPhoto } from '@/lib/photosSite/choix'
import { FiltreMetier } from '../FiltreMetier'
import { LignePhotoFixe } from '../LignePhotoFixe'
import { LignesRealisations, type ReponseListe } from '../LignesRealisations'
import { SectionAdmin } from '../SectionAdmin'
import { BoutonAjouter, CadreEcran, PhotoIndisponible } from './CadreEcran'

/* La page Réalisations : sa photo du haut, puis la galerie, filtrable par métier.
   choix : null si les photos du site n'ont pas pu être lues (la galerie reste). */
export function EcranRealisations({
  choix,
  photos,
  filtre,
  deplacer,
  demoVisibles,
}: {
  choix: Partial<Record<CleImage, ChoixPhoto>> | null
  photos: Photo[]
  filtre: MetierId | null
  deplacer: (nom: string, sens: -1 | 1, vue: ListeOrdre) => Promise<ReponseListe>
  demoVisibles: boolean
}) {
  return (
    <CadreEcran retour={retourVers('menu', 'menu')} titre="Réalisations">
      <SectionAdmin titre="Haut de page">
        {choix ? <LignePhotoFixe cle="realisations" choix={choix.realisations} ecran="realisations" large /> : <PhotoIndisponible />}
      </SectionAdmin>
      <SectionAdmin
        titre="Galerie"
        droite={<BoutonAjouter href="/admin/ajouter?vers=galerie" />}
        outils={<FiltreMetier filtre={filtre} chemin="/admin/site/realisations" />}
        aide={`La galerie, son lien dans le menu du site et la mosaïque de l’accueil apparaissent dès ${MINIMUM_GALERIE} photos.`}
      >
        <LignesRealisations
          photos={photos}
          vue={{ liste: 'galerie', metier: filtre }}
          ecran="realisations"
          deplacer={deplacer}
          demoVisibles={demoVisibles}
          vide={filtre ? 'Aucune réalisation de ce métier dans la galerie.' : 'Aucune réalisation dans la galerie pour l’instant.'}
        />
      </SectionAdmin>
    </CadreEcran>
  )
}
