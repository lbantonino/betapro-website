import Link from 'next/link'
import type { CleImage } from '@/content/images'
import { METIERS_TUILES, metierParId } from '@/content/metiers'
import { retourVers } from '@/lib/admin/ecrans'
import { dansListe, MINIMUM_GALERIE } from '@/lib/photos/selection'
import type { Photo } from '@/lib/photos/types'
import type { ChoixPhoto } from '@/lib/photosSite/choix'
import { LignePhotoFixe } from '../LignePhotoFixe'
import { SectionAdmin } from '../SectionAdmin'
import { CadreEcran, classeCarte, Fleche, INDISPONIBLE, pluriel } from './CadreEcran'

type Choix = Partial<Record<CleImage, ChoixPhoto>>

function Photos({ cles, choix }: { cles: CleImage[]; choix: Choix }) {
  return cles.map((cle) => <LignePhotoFixe key={cle} cle={cle} choix={choix[cle]} ecran="accueil" />)
}

/* L'accueil du site, section par section. photos : les réalisations, ou null
   si elles n'ont pas pu être lues (seul le compte de la mosaïque en dépend). */
export function EcranAccueil({ choix, photos }: { choix: Choix; photos: Photo[] | null }) {
  const nbGalerie = photos?.filter((p) => !p.corbeilleLe && dansListe(p, { liste: 'galerie', metier: null })).length
  return (
    <CadreEcran retour={retourVers('menu', 'menu')} titre="Accueil">
      <SectionAdmin titre="Haut de page" grille>
        <Photos cles={['heros', 'herosRenover', 'herosFinir']} choix={choix} />
      </SectionAdmin>
      <SectionAdmin titre="Les tuiles des métiers" grille>
        <Photos cles={METIERS_TUILES.map((id) => metierParId(id).image)} choix={choix} />
      </SectionAdmin>
      <SectionAdmin titre="Les cartes" grille aide="La carte « Un seul service » montre les photos des métiers : changez-les dans « Les tuiles des métiers ».">
        <Photos cles={['services', 'renovationComplete']} choix={choix} />
      </SectionAdmin>
      <SectionAdmin
        titre="Mosaïque des réalisations"
        aide={`Apparaît dès ${MINIMUM_GALERIE} photos dans la galerie. Son fond par défaut est la photo « Rénovation complète » des cartes.`}
      >
        <Link href="/admin/site/realisations" className={`${classeCarte} pl-4 lg:min-h-[88px] lg:px-6 lg:hover:border-[#5a5353]`}>
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="text-base leading-tight font-semibold">Reprend la galerie de la page Réalisations</span>
            <span className="text-sm text-texte-2">{nbGalerie === undefined ? INDISPONIBLE : `${pluriel(nbGalerie, 'photo')} dans la galerie`}</span>
          </span>
          <Fleche />
        </Link>
      </SectionAdmin>
      <SectionAdmin titre="Être rappelé">
        <LignePhotoFixe cle="rappel" choix={choix.rappel} ecran="accueil" large />
      </SectionAdmin>
    </CadreEcran>
  )
}
