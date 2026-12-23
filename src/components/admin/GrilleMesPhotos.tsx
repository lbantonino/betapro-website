'use client'

import { urlImage } from '@/lib/photos/url'

/* Une réalisation que Salvatore peut prendre comme photo d'un emplacement. */
export type PhotoChoisissable = { publicId: string; largeur: number; hauteur: number; titreFr: string; titreNl: string; demo: boolean }

/* La grille de « Choisir parmi mes photos » : une photo plus étroite que le
   minimum de l'emplacement est grisée et ne se choisit pas. */
export function GrilleMesPhotos({
  photos,
  seuil,
  desactivee,
  onChoisir,
}: {
  photos: PhotoChoisissable[]
  seuil: number
  desactivee: boolean
  onChoisir(p: PhotoChoisissable): void
}) {
  if (photos.length === 0) {
    return (
      <p className="m-0 rounded-coin border border-dashed border-bordure-champ px-4 py-7 text-center text-[15px] text-texte">
        Aucune réalisation pour l&apos;instant.
      </p>
    )
  }
  return (
    <ul className="m-0 grid list-none grid-cols-2 gap-2.5 p-0 lg:grid-cols-4 lg:gap-4 2xl:grid-cols-5">
      {photos.map((p) => {
        const petite = p.largeur < seuil
        return (
          <li key={p.publicId}>
            <button
              type="button"
              disabled={petite || desactivee}
              onClick={() => onChoisir(p)}
              className="flex min-h-11 w-full cursor-pointer flex-col gap-1.5 rounded-coin border border-bordure-champ bg-surface p-1.5 text-left text-white lg:h-full lg:enabled:hover:border-texte-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- vignette Cloudinary de l'admin */}
              <img
                src={urlImage(p.publicId, { largeur: 320, hauteur: 240 })}
                alt=""
                className="block aspect-[4/3] w-full rounded-[4px] object-cover"
              />
              <span className="px-0.5 text-sm leading-tight font-medium">{p.titreFr}</span>
              {p.demo && <span className="mx-0.5 w-fit rounded-[3px] bg-black/75 px-[7px] py-0.5 text-[12px] text-texte">Démo</span>}
              {petite && <span className="px-0.5 text-[13px] leading-[1.3] text-[#f2a0a0]">Trop petite pour cet endroit</span>}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
