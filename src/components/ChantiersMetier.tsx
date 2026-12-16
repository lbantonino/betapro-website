'use client'

import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import type { Photo as PhotoSite } from '@/lib/photos/types'
import { Photo } from './Photo'
import { useVisionneuse, Visionneuse } from './Visionneuse'

/* Les chantiers d'un métier, titre et légende sous chaque photo. Une photo
   s'ouvre dans la visionneuse, comme sur les réalisations, et l'on passe
   aux autres chantiers du métier. */
export function ChantiersMetier({ langue, photos }: { langue: Langue; photos: PhotoSite[] }) {
  const t = TEXTES[langue].galerie
  const visionneuse = useVisionneuse()
  return (
    <>
      <div className={`grid gap-6 sm:grid-cols-2 ${photos.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
        {photos.map((photo, i) => (
          <figure key={photo.publicId} className="m-0">
            <button
              type="button"
              aria-label={`${t.agrandir} ${photo.titre[langue]}`}
              onClick={(e) => visionneuse.ouvrir(i, e.currentTarget)}
              className="group relative block aspect-[4/3] w-full cursor-zoom-in overflow-hidden rounded-coin"
            >
              <Photo
                publicId={photo.publicId}
                alt=""
                ratio={4 / 3}
                largeurs={[400, 640, 960]}
                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                className="absolute inset-0 h-full w-full object-cover transition-[transform,filter] duration-[600ms] ease-out [filter:grayscale(.15)] group-hover:[filter:grayscale(0)] motion-safe:group-hover:scale-[1.03]"
              />
            </button>
            <figcaption className="pt-4">
              <span className="titre block text-[22px] leading-tight">{photo.titre[langue]}</span>
              {photo.legende[langue] && (
                <span className="mt-1.5 block text-[15px] leading-[1.5] text-texte-2">{photo.legende[langue]}</span>
              )}
            </figcaption>
          </figure>
        ))}
      </div>
      {visionneuse.ouverte !== null && (
        <Visionneuse
          photos={photos}
          indexDepart={visionneuse.ouverte}
          langue={langue}
          surFermer={visionneuse.fermer}
        />
      )}
    </>
  )
}
