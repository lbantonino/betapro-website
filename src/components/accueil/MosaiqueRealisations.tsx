import Link from 'next/link'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import type { Photo as PhotoSite } from '@/lib/photos/types'
import { chemin } from '@/lib/routes'
import { Photo } from '../Photo'

/* Les 4 premières réalisations : une grande, une large, deux petites.
   La vue ne l'affiche que lorsque la galerie a assez de vraies photos. */
const CASES = [
  'col-span-2 row-span-2',
  'col-span-2',
  '',
  '',
]

export function MosaiqueRealisations({ langue, photos }: { langue: Langue; photos: PhotoSite[] }) {
  const t = TEXTES[langue]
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
              <Photo
                publicId={photo.publicId}
                alt={photo.legende[langue]}
                largeurs={i === 0 ? [640, 960, 1280] : [400, 640, 960]}
                sizes={i < 2 ? '(min-width: 768px) 50vw, 100vw' : '(min-width: 768px) 25vw, 50vw'}
                className="absolute inset-0 h-full w-full object-cover [filter:grayscale(.15)]"
              />
              <figcaption className="titre absolute bottom-0 left-0 rounded-tr-coin bg-noir px-4 py-2.5 text-[16px] leading-tight md:text-[20px]">
                {photo.titre[langue]}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}
