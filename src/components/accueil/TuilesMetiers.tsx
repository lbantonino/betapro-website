import Link from 'next/link'
import { METIERS_TUILES, metierParId } from '@/content/metiers'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import type { ImagesSite } from '@/lib/photosSite/choix'
import { chemin } from '@/lib/routes'
import { Photo } from '../Photo'

/* Les 7 métiers en tuiles carrées, plus la tuile rouge vers le rappel.
   Chaque tuile montre la photo choisie pour son métier. */
export function TuilesMetiers({ langue, images }: { langue: Langue; images: ImagesSite }) {
  const t = TEXTES[langue]
  return (
    <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:gap-4 lg:grid-cols-[repeat(auto-fit,minmax(280px,1fr))]">
      {METIERS_TUILES.map((id) => {
        const metier = metierParId(id)
        const image = images[metier.image]
        return (
          <li key={id} data-testid="tuile-metier">
            <Link
              href={chemin('metier', langue, id)}
              data-testid={`tuile-${id}`}
              className="group relative block aspect-square overflow-hidden rounded-coin no-underline"
            >
              <Photo
                publicId={image.publicId}
                alt=""
                ratio={1}
                largeurs={[320, 480, 640, 800]}
                sizes="(min-width: 1024px) 25vw, 50vw"
                position={image.position}
                className="absolute inset-0 h-full w-full object-cover transition-[transform,filter] duration-[600ms] ease-out [filter:grayscale(.5)_brightness(.6)] group-hover:[filter:grayscale(0)_brightness(.75)] group-focus-visible:[filter:grayscale(0)_brightness(.75)] motion-safe:group-hover:scale-[1.04]"
              />
              <span className="absolute inset-x-4 bottom-4 sm:inset-x-6 sm:bottom-[22px]">
                <span className="titre block text-[18px] leading-[1.05] sm:text-2xl">{metier.nom[langue]}</span>
                <span className="mt-2 hidden text-[15px] text-texte sm:block">{metier.resume[langue]}</span>
              </span>
            </Link>
          </li>
        )
      })}
      <li>
        <a
          href="#rappel"
          className="flex aspect-square flex-col justify-between rounded-coin bg-rouge p-5 no-underline transition-colors hover:bg-rouge-survol sm:p-7"
        >
          <span className="titre text-[20px] leading-[1.05] sm:text-[30px]">{t.accueil.tuileRouge}</span>
          <span className="text-[15px] font-semibold text-white sm:text-base">
            {t.accueil.tuileRougeSuite} {t.boutons.etreRappele}
          </span>
        </a>
      </li>
    </ul>
  )
}
