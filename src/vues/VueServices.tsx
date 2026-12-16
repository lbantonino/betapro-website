import Link from 'next/link'
import { BandeauPage } from '@/components/BandeauPage'
import { Photo } from '@/components/Photo'
import { IMAGES } from '@/content/images'
import { METIERS } from '@/content/metiers'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import { photoDuMetier } from '@/lib/photos/selection'
import type { Photo as PhotoSite } from '@/lib/photos/types'
import { chemin } from '@/lib/routes'

/* La vue d'ensemble des services : les 8 métiers, un par ligne, chacun
   avec sa photo et un lien vers sa page. Pas de fond ni de cadre : la photo
   arrondie et le texte posés sur le noir de la page. */
export function VueServices({ langue, photos }: { langue: Langue; photos: PhotoSite[] }) {
  const t = TEXTES[langue]
  return (
    <>
      <BandeauPage langue={langue} titre={t.services.titre} intro={t.services.intro} image="services" />
      <div className="marges py-20 md:py-28">
        <ul className="conteneur m-0 grid list-none gap-14 p-0 md:gap-20">
          {METIERS.map((metier) => {
            const photo = photoDuMetier(photos, metier.id)
            const image = IMAGES[metier.image]
            return (
              <li key={metier.id}>
                <Link
                  href={chemin('metier', langue, metier.id)}
                  data-testid="ligne-metier"
                  className="group grid items-center gap-7 no-underline md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-14"
                >
                  <span className="relative block aspect-[16/10] overflow-hidden rounded-coin">
                    <Photo
                      publicId={photo?.publicId ?? image.publicId}
                      alt=""
                      largeurs={[480, 800, 1200]}
                      sizes="(min-width: 768px) 42vw, 100vw"
                      position={photo ? undefined : image.position}
                      className="absolute inset-0 h-full w-full object-cover transition-[transform,filter] duration-[600ms] ease-out [filter:grayscale(.5)_brightness(.7)] group-hover:[filter:grayscale(0)_brightness(.8)] motion-safe:group-hover:scale-[1.03]"
                    />
                  </span>
                  <span className="flex flex-col justify-center">
                    <span className="titre block text-[clamp(28px,2.6vw,36px)] leading-[1.05]">{metier.nom[langue]}</span>
                    <span aria-hidden="true" className="my-5 block h-[3px] w-12 bg-rouge transition-[width] duration-300 group-hover:w-20" />
                    <span className="block max-w-[560px] text-[17px] leading-[1.6] text-texte-2">{metier.intro[langue]}</span>
                    <span className="mt-6 block text-base font-semibold text-white underline decoration-rouge decoration-2 underline-offset-[6px]">
                      {t.services.voir}
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </>
  )
}
