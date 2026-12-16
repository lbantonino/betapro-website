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

/* La largeur des cartes sur grand écran, sur 12 colonnes : large puis
   étroite, puis étroite et large, pour une mosaïque qui alterne. */
const LARGEURS = ['lg:col-span-7', 'lg:col-span-5', 'lg:col-span-5', 'lg:col-span-7']

/* La vue d'ensemble des services : les 8 métiers en cartes. Chaque carte
   est une photo en couleur, avec le nom du métier, sa présentation et le
   lien vers sa page posés en bas, sur un dégradé sombre. */
export function VueServices({ langue, photos }: { langue: Langue; photos: PhotoSite[] }) {
  const t = TEXTES[langue]
  return (
    <>
      <BandeauPage langue={langue} titre={t.services.titre} intro={t.services.intro} image="services" />
      <div className="marges py-20 md:py-28">
        <ul className="conteneur m-0 grid list-none gap-4 p-0 sm:grid-cols-2 md:gap-5 lg:grid-cols-12">
          {METIERS.map((metier, i) => {
            const photo = photoDuMetier(photos, metier.id)
            const image = IMAGES[metier.image]
            const large = LARGEURS[i % 4] === 'lg:col-span-7'
            return (
              <li key={metier.id} className={LARGEURS[i % 4]}>
                <Link
                  href={chemin('metier', langue, metier.id)}
                  data-testid="ligne-metier"
                  className="group relative flex h-full min-h-[440px] flex-col justify-end overflow-hidden rounded-coin p-6 no-underline sm:min-h-[500px] md:p-9 lg:min-h-[540px]"
                >
                  <Photo
                    publicId={photo?.publicId ?? image.publicId}
                    alt=""
                    largeurs={[480, 800, 1200]}
                    sizes={large ? '(min-width: 1024px) 58vw, (min-width: 640px) 50vw, 100vw' : '(min-width: 1024px) 42vw, (min-width: 640px) 50vw, 100vw'}
                    position={photo ? undefined : image.position}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out motion-safe:group-hover:scale-[1.04]"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.1)_0%,rgba(0,0,0,.2)_35%,rgba(0,0,0,.88)_100%)] transition-opacity duration-500 group-hover:opacity-90"
                  />
                  <span className="relative block">
                    <span className="titre block text-[clamp(30px,3vw,44px)] leading-[1.02]">{metier.nom[langue]}</span>
                    <span
                      aria-hidden="true"
                      className="my-5 block h-[3px] w-12 bg-rouge transition-[width] duration-300 group-hover:w-20"
                    />
                    <span className="block max-w-[540px] text-[16px] leading-[1.6] text-white/85 md:text-[17px]">
                      {metier.intro[langue]}
                    </span>
                    <span className="mt-6 inline-block text-base font-semibold text-white underline decoration-rouge decoration-2 underline-offset-[6px]">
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
