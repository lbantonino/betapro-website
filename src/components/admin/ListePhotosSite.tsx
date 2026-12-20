import Link from 'next/link'
import { IMAGES, type CleImage } from '@/content/images'
import { urlImage } from '@/lib/photos/url'
import { EMPLACEMENTS, GROUPES, type ChoixPhoto } from '@/lib/photosSite/choix'

/* « Photo de démo » tant que la photo est celle livrée avec le site, y compris
   quand le client est revenu à elle ; « Votre photo » sinon. */
export function estPhotoDeDemo(cle: CleImage, choix: ChoixPhoto | undefined): boolean {
  return !choix || choix.publicId === IMAGES[cle].publicId
}

function Ligne({ cle, choix }: { cle: CleImage; choix: ChoixPhoto | undefined }) {
  const demo = estPhotoDeDemo(cle, choix)
  const { nom, ou } = EMPLACEMENTS[cle]
  const publicId = choix?.publicId ?? IMAGES[cle].publicId
  const position = choix?.position ?? IMAGES[cle].position
  return (
    <Link
      href={`/admin/photos/${cle}`}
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
        <span className="text-base leading-tight font-semibold">{nom}</span>
        <span className="text-[13px] leading-[1.35] text-texte-2">{ou}</span>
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

/* Les 14 photos fixes du site, en trois groupes. */
export function ListePhotosSite({ choix }: { choix: Partial<Record<CleImage, ChoixPhoto>> }) {
  return (
    <>
      {GROUPES.map((g) => (
        <section key={g.nom} className="flex flex-col gap-2">
          <h2 className="titre m-0 mb-1 flex items-baseline gap-2 text-xl tracking-[0.04em]">
            <span>{g.nom}</span>
            <span className="font-texte text-sm font-normal tracking-normal text-texte-2 normal-case">
              {g.cles.length} photos
            </span>
          </h2>
          {g.cles.map((cle) => (
            <Ligne key={cle} cle={cle} choix={choix[cle]} />
          ))}
        </section>
      ))}
    </>
  )
}
