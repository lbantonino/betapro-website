'use client'

import Link from 'next/link'
import { useRef, useState } from 'react'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import type { Photo as PhotoSite } from '@/lib/photos/types'
import { chemin } from '@/lib/routes'
import { Photo } from '../Photo'
import { Visionneuse } from '../Visionneuse'

/* Les 4 premières réalisations : une grande, une large, deux petites.
   La vue ne l'affiche que lorsque la galerie a assez de vraies photos. Une
   photo s'ouvre dans la visionneuse, d'où l'on passe à toutes les autres
   réalisations. */
const CASES = [
  'col-span-2 row-span-2',
  'col-span-2',
  '',
  '',
]

export function MosaiqueRealisations({ langue, photos }: { langue: Langue; photos: PhotoSite[] }) {
  const t = TEXTES[langue]
  const [ouverte, setOuverte] = useState<number | null>(null)
  const declencheur = useRef<HTMLButtonElement | null>(null)
  function fermer() {
    setOuverte(null)
    declencheur.current?.focus()
  }
  return (
    <section aria-labelledby="titre-realisations" className="marges pb-20 md:pb-28">
      <div className="conteneur">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6 md:mb-12">
          <h2 id="titre-realisations" className="titre-section m-0">
            {t.menu.realisations}
          </h2>
          <Link
            href={chemin('realisations', langue)}
            className="text-base font-semibold text-white underline decoration-rouge decoration-2 underline-offset-[6px] hover:text-texte-2"
          >
            {t.boutons.voirRealisations}
          </Link>
        </div>
        <div className="grid auto-rows-[180px] grid-cols-2 gap-3 sm:gap-4 md:auto-rows-[300px] md:grid-cols-4">
          {photos.slice(0, 4).map((photo, i) => (
            <figure key={photo.publicId} className={`relative m-0 overflow-hidden rounded-coin ${CASES[i]}`}>
              <button
                type="button"
                aria-label={`${t.galerie.agrandir} ${photo.titre[langue]}`}
                onClick={(e) => {
                  declencheur.current = e.currentTarget
                  setOuverte(i)
                }}
                className="group absolute inset-0 block h-full w-full cursor-zoom-in"
              >
                <Photo
                  publicId={photo.publicId}
                  alt=""
                  largeurs={i === 0 ? [640, 960, 1280] : [400, 640, 960]}
                  sizes={i < 2 ? '(min-width: 768px) 50vw, 100vw' : '(min-width: 768px) 25vw, 50vw'}
                  className="absolute inset-0 h-full w-full object-cover transition-[transform,filter] duration-[600ms] ease-out [filter:grayscale(.15)] group-hover:[filter:grayscale(0)] motion-safe:group-hover:scale-[1.03]"
                />
              </button>
              <figcaption className="titre pointer-events-none absolute bottom-0 left-0 rounded-tr-coin bg-noir px-4 py-2.5 text-[16px] leading-tight md:text-[20px]">
                {photo.titre[langue]}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
      {ouverte !== null && (
        <Visionneuse photos={photos} indexDepart={ouverte} langue={langue} surFermer={fermer} />
      )}
    </section>
  )
}
