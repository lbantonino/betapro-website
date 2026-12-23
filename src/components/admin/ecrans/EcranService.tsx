import type { CleImage } from '@/content/images'
import { metierParId, type MetierId } from '@/content/metiers'
import { ecranDuService, retourVers } from '@/lib/admin/ecrans'
import { MINIMUM_CHANTIERS, type ListeOrdre } from '@/lib/photos/selection'
import type { Photo } from '@/lib/photos/types'
import type { ChoixPhoto } from '@/lib/photosSite/choix'
import { LignePhotoFixe } from '../LignePhotoFixe'
import { LignesRealisations, type ReponseListe } from '../LignesRealisations'
import { SectionAdmin } from '../SectionAdmin'
import { BoutonAjouter, CadreEcran, PhotoIndisponible } from './CadreEcran'

/* La page d'un service : sa photo du haut, ses réalisations, « Être rappelé ».
   choix : null si les photos du site n'ont pas pu être lues (la liste reste). */
export function EcranService({
  metier,
  choix,
  photos,
  deplacer,
  demoVisibles,
}: {
  metier: MetierId
  choix: Partial<Record<CleImage, ChoixPhoto>> | null
  photos: Photo[]
  deplacer: (nom: string, sens: -1 | 1, vue: ListeOrdre) => Promise<ReponseListe>
  demoVisibles: boolean
}) {
  const m = metierParId(metier)
  const ecran = ecranDuService(metier)
  return (
    <CadreEcran retour={retourVers('services', 'services')} titre={m.nom.fr}>
      <SectionAdmin titre="Haut de page">
        {choix ? <LignePhotoFixe cle={m.image} choix={choix[m.image]} ecran={ecran} large /> : <PhotoIndisponible />}
      </SectionAdmin>
      <SectionAdmin
        titre={`Nos réalisations en ${m.nom.fr.toLowerCase()}`}
        droite={<BoutonAjouter href={`/admin/ajouter?vers=service&metier=${metier}`} />}
        aide={`La section apparaît dès ${MINIMUM_CHANTIERS} photos.`}
      >
        <LignesRealisations
          photos={photos}
          vue={{ liste: 'service', metier }}
          ecran={ecran}
          deplacer={deplacer}
          demoVisibles={demoVisibles}
          vide="Aucune réalisation sur cette page pour l’instant."
        />
      </SectionAdmin>
      <SectionAdmin titre="Être rappelé">
        {choix ? <LignePhotoFixe cle="rappel" choix={choix.rappel} ecran={ecran} large /> : <PhotoIndisponible />}
      </SectionAdmin>
    </CadreEcran>
  )
}
