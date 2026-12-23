'use client'

import Link from 'next/link'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import type { Photo as PhotoSite } from '@/lib/photos/types'
import { chemin } from '@/lib/routes'
import { Photo } from '../Photo'
import { useVisionneuse, Visionneuse } from '../Visionneuse'

/* Les 4 premières réalisations, une grande et trois petites, puis une
   case photo qui mène à toutes les réalisations. La vue ne l'affiche que
   lorsque la galerie a assez de vraies photos. Une photo s'ouvre dans la
   visionneuse, qui fait défiler ces 4 photos seulement. */
const CASES = ['col-span-2 row-span-2', '', '', '']

export function MosaiqueRealisations({
  langue,
  photos,
  fondParDefaut,
}: {
  langue: Langue
  photos: PhotoSite[]
  /** Le publicId du fond de la dernière case, quand il n'y a pas de 5e photo. */
  fondParDefaut: string
}) {
  const t = TEXTES[langue]
  const visionneuse = useVisionneuse()
  const montrees = photos.slice(0, 4)
  const autres = photos.length - montrees.length
  /* Le fond de la case « toutes les réalisations » : la photo suivante,
     ou une image du site s'il n'y en a pas d'autre. */
  const fondSuite = photos[4]?.publicId ?? fondParDefaut
  return (
    <section aria-labelledby="titre-realisations" className="marges pb-20 md:pb-28">
      <div className="conteneur">
        <h2 id="titre-realisations" className="titre-section m-0 mb-10 text-center md:mb-12 md:text-left">
          {t.menu.realisations}
        </h2>
        <div className="grid auto-rows-[180px] grid-cols-2 gap-3 sm:gap-4 md:auto-rows-[300px] md:grid-cols-4">
          {montrees.map((photo, i) => (
            <figure key={photo.publicId} className={`relative m-0 overflow-hidden rounded-coin ${CASES[i]}`}>
              <button
                type="button"
                aria-label={`${t.galerie.agrandir} ${photo.titre[langue]}`}
                onClick={(e) => visionneuse.ouvrir(i, e.currentTarget)}
                className="group absolute inset-0 block h-full w-full cursor-zoom-in"
              >
                <Photo
                  publicId={photo.publicId}
                  alt=""
                  largeurs={i === 0 ? [640, 960, 1280] : [400, 640, 960]}
                  sizes={i === 0 ? '(min-width: 768px) 50vw, 100vw' : '(min-width: 768px) 25vw, 50vw'}
                  className="absolute inset-0 h-full w-full object-cover transition-[transform,filter] duration-[600ms] ease-out [filter:grayscale(.15)] group-hover:[filter:grayscale(0)] motion-safe:group-hover:scale-[1.03]"
                />
              </button>
              <figcaption className="titre pointer-events-none absolute bottom-0 left-0 rounded-tr-coin bg-fond px-4 py-2.5 text-[16px] leading-tight md:text-[20px]">
                {photo.titre[langue]}
              </figcaption>
            </figure>
          ))}
          <Link
            href={chemin('realisations', langue)}
            className="group relative flex flex-col justify-between overflow-hidden rounded-coin p-4 text-white no-underline md:p-6"
          >
            <Photo
              publicId={fondSuite}
              alt=""
              largeurs={[400, 640, 960]}
              sizes="(min-width: 768px) 25vw, 50vw"
              className="absolute inset-0 h-full w-full object-cover [filter:grayscale(.3)_brightness(.38)] transition-[transform,filter] duration-[600ms] ease-out group-hover:[filter:grayscale(0)_brightness(.3)] motion-safe:group-hover:scale-[1.04]"
            />
            <span aria-hidden="true" className="relative ml-auto flex size-11 items-center justify-center rounded-full bg-rouge transition-transform duration-300 group-hover:translate-x-1 md:size-12">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </span>
            <span className="relative">
              {autres > 0 && (
                <span aria-hidden="true" className="titre block text-[40px] leading-none md:text-[64px]">
                  +{autres}
                </span>
              )}
              <span className="titre mt-2 block text-[17px] leading-tight md:text-[22px]">{t.boutons.voirRealisations}</span>
            </span>
          </Link>
        </div>
      </div>
      {visionneuse.ouverte !== null && (
        <Visionneuse
          photos={montrees}
          indexDepart={visionneuse.ouverte}
          langue={langue}
          surFermer={visionneuse.fermer}
        />
      )}
    </section>
  )
}
