import Link from 'next/link'
import { IMAGES, type CleImage } from '@/content/images'
import { aussiSur, type EcranAdmin } from '@/lib/admin/ecrans'
import { urlImage } from '@/lib/photos/url'
import type { ChoixPhoto } from '@/lib/photosSite/choix'
import { EMPLACEMENTS, estPhotoDeDemo } from '@/lib/photosSite/emplacements'

/* Une photo fixe dans un écran de page : vignette, nom, où elle apparaît aussi,
   et si c'est encore la photo de démo. Mène à sa fiche, avec le retour ici. */
export function LignePhotoFixe({ cle, choix, ecran }: { cle: CleImage; choix: ChoixPhoto | undefined; ecran: EcranAdmin }) {
  const demo = estPhotoDeDemo(cle, choix)
  const ailleurs = aussiSur(cle, ecran)
  const publicId = choix?.publicId ?? IMAGES[cle].publicId
  const position = choix?.position ?? IMAGES[cle].position
  return (
    <Link
      href={`/admin/photos/${cle}?retour=${ecran}`}
      className="flex items-center gap-3 rounded-coin border border-bordure bg-surface py-2 pr-2.5 pl-2 text-white no-underline"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- photo Cloudinary de l'admin */}
      <img
        src={urlImage(publicId, { largeur: 184, hauteur: 138, sansRecadrage: Boolean(position) })}
        alt=""
        className="h-[69px] w-[92px] flex-none rounded-[4px] object-cover"
        style={position ? { objectPosition: position } : undefined}
      />
      <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <span className="text-base leading-tight font-semibold">{EMPLACEMENTS[cle].nom}</span>
        {ailleurs && <span className="text-[13px] leading-[1.35] text-texte-2">{ailleurs}</span>}
        <span
          className={`mt-0.5 self-start rounded-[3px] border px-[7px] py-px text-xs font-medium ${
            demo ? 'border-dashed border-[#5a5353] text-texte' : 'border-solid border-rouge text-white'
          }`}
        >
          {demo ? 'Photo de démo' : 'Votre photo'}
        </span>
      </span>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#969696" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="flex-none">
        <path d="m9 6 6 6-6 6" />
      </svg>
    </Link>
  )
}
