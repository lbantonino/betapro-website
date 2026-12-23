import Link from 'next/link'
import { IMAGES, type CleImage } from '@/content/images'
import { aussiSur, type EcranAdmin } from '@/lib/admin/ecrans'
import { urlImage } from '@/lib/photos/url'
import type { ChoixPhoto } from '@/lib/photosSite/choix'
import { EMPLACEMENTS, estPhotoDeDemo } from '@/lib/photosSite/emplacements'
import { classeCartePhoto, classeTexteCarte } from './gabarits'

/* Une photo fixe dans un écran de page : vignette, nom, où elle apparaît aussi,
   et si c'est encore la photo de démo. Mène à sa fiche, avec le retour ici.
   large : la seule photo de sa section ; sur ordinateur, elle prend toute la
   largeur, son texte à côté. */
export function LignePhotoFixe({ cle, choix, ecran, large = false }: { cle: CleImage; choix: ChoixPhoto | undefined; ecran: EcranAdmin; large?: boolean }) {
  const demo = estPhotoDeDemo(cle, choix)
  const ailleurs = aussiSur(cle, ecran)
  const publicId = choix?.publicId ?? IMAGES[cle].publicId
  const position = choix?.position ?? IMAGES[cle].position
  const url = (largeur: number, hauteur: number) => urlImage(publicId, { largeur, hauteur, sansRecadrage: Boolean(position) })
  return (
    <Link
      href={`/admin/photos/${cle}?retour=${ecran}`}
      className={`flex items-center gap-3 rounded-coin border border-bordure bg-surface py-2 pr-2.5 pl-2 text-white no-underline ${classeCartePhoto} ${large ? 'lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]' : ''}`}
    >
      <picture className="contents">
        <source className="hidden" media="(min-width: 1024px)" srcSet={large ? `${url(720, 405)} 1x, ${url(1440, 810)} 2x` : `${url(360, 270)} 1x, ${url(720, 540)} 2x`} />
        <img
          src={url(184, 138)}
          alt=""
          className={`h-[69px] w-[92px] flex-none rounded-[4px] object-cover lg:h-auto lg:w-full lg:rounded-none ${large ? 'lg:aspect-video' : 'lg:aspect-[4/3]'}`}
          style={position ? { objectPosition: position } : undefined}
        />
      </picture>
      <span className={`flex min-w-0 flex-1 flex-col gap-[3px] ${classeTexteCarte} ${large ? 'lg:justify-center lg:px-7' : ''}`}>
        <span className={`text-base leading-tight font-semibold ${large ? 'lg:text-xl' : 'lg:text-[17px]'}`}>{EMPLACEMENTS[cle].nom}</span>
        {ailleurs && <span className="text-[13px] leading-[1.35] text-texte-2 lg:text-sm">{ailleurs}</span>}
        <span
          className={`mt-0.5 self-start rounded-[3px] border px-[7px] py-px text-xs font-medium ${large ? '' : 'lg:mt-auto'} ${
            demo ? 'border-dashed border-[#5a5353] text-texte' : 'border-solid border-rouge text-white'
          }`}
        >
          {demo ? 'Photo de démo' : 'Votre photo'}
        </span>
      </span>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#969696" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="flex-none lg:hidden">
        <path d="m9 6 6 6-6 6" />
      </svg>
    </Link>
  )
}
