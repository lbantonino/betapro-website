import Link from 'next/link'
import { IMAGES, type CleImage } from '@/content/images'
import { METIERS } from '@/content/metiers'
import { cheminEcran, ecranDuService, retourVers } from '@/lib/admin/ecrans'
import { chantiersAffiches, photosVisibles } from '@/lib/photos/selection'
import type { Photo } from '@/lib/photos/types'
import { urlImage } from '@/lib/photos/url'
import type { ChoixPhoto } from '@/lib/photosSite/choix'
import { classeCartePhoto, classeTexteCarte } from '../gabarits'
import { LignePhotoFixe } from '../LignePhotoFixe'
import { SectionAdmin } from '../SectionAdmin'
import { CadreEcran, classeCarte, Fleche, pluriel } from './CadreEcran'

type Choix = Partial<Record<CleImage, ChoixPhoto>>

/* La page Services : sa photo du haut, puis un lien par service. photos : les
   réalisations, ou null si elles n'ont pas pu être lues (les comptes se taisent).
   Le compte de chaque service suit le site : photos visibles, section à partir de 3. */
export function EcranServices({ choix, photos, demoVisibles }: { choix: Choix; photos: Photo[] | null; demoVisibles: boolean }) {
  const visibles = photos && photosVisibles(photos, { demoVisibles })
  return (
    <CadreEcran retour={retourVers('menu', 'menu')} titre="Services">
      <SectionAdmin titre="Haut de page">
        <LignePhotoFixe cle="services" choix={choix.services} ecran="services" large />
      </SectionAdmin>
      <SectionAdmin titre="Les services" grille>
        {METIERS.map((m) => {
          const publicId = choix[m.image]?.publicId ?? IMAGES[m.image].publicId
          const n = visibles ? chantiersAffiches(visibles, m.id).length : undefined
          return (
            <Link key={m.id} href={cheminEcran(ecranDuService(m.id))} className={`${classeCarte} ${classeCartePhoto}`}>
              <picture className="contents">
                <source
                  className="hidden"
                  media="(min-width: 1024px)"
                  srcSet={`${urlImage(publicId, { largeur: 360, hauteur: 270 })} 1x, ${urlImage(publicId, { largeur: 720, hauteur: 540 })} 2x`}
                />
                <img
                  src={urlImage(publicId, { largeur: 112, hauteur: 112 })}
                  alt=""
                  width={56}
                  height={56}
                  className="size-14 flex-none rounded-[4px] object-cover lg:aspect-[4/3] lg:h-auto lg:w-full lg:rounded-none"
                />
              </picture>
              <span className={`flex min-w-0 flex-1 flex-col gap-1 ${classeTexteCarte}`}>
                <span className="text-base leading-tight font-semibold lg:text-[17px]">{m.nom.fr}</span>
                {n !== undefined && <span className="text-sm text-texte-2">{`${pluriel(n, 'réalisation')} sur la page`}</span>}
              </span>
              <Fleche className="lg:hidden" />
            </Link>
          )
        })}
      </SectionAdmin>
    </CadreEcran>
  )
}
