import Link from 'next/link'
import { BandeauPage } from '@/components/BandeauPage'
import { lienDevis } from '@/components/liens'
import { Photo } from '@/components/Photo'
import { METIERS } from '@/content/metiers'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import type { ImagesSite } from '@/lib/photosSite/choix'
import { chemin } from '@/lib/routes'

/* La vue d'ensemble des services : les 8 métiers en cartes égales, sur 3
   colonnes sur ordinateur. Chaque carte est une photo en couleur, avec le
   nom du métier, sa présentation et le lien vers sa page posés en bas, sur
   un dégradé sombre. En 9e, une carte rouge sans photo, « Un autre
   projet ? », mène à la demande de devis ; seule sur sa ligne sur
   tablette, elle prend les 2 colonnes. */
export function VueServices({ langue, images }: { langue: Langue; images: ImagesSite }) {
  const t = TEXTES[langue]
  return (
    <>
      <BandeauPage langue={langue} titre={t.services.titre} intro={t.services.intro} images={images} image="services" />
      <div className="marges py-20 md:py-28">
        <ul className="conteneur m-0 grid list-none gap-4 p-0 sm:grid-cols-2 md:gap-5 lg:grid-cols-3">
          {METIERS.map((metier) => {
            const image = images[metier.image]
            return (
              <li key={metier.id}>
                <Link
                  href={chemin('metier', langue, metier.id)}
                  data-testid="ligne-metier"
                  className="group relative flex h-full min-h-[440px] flex-col justify-end overflow-hidden rounded-coin p-6 no-underline sm:min-h-[500px] md:p-9 lg:min-h-[540px]"
                >
                  <Photo
                    publicId={image.publicId}
                    alt=""
                    largeurs={[480, 800, 1200]}
                    sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                    position={image.position}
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
          <li className="sm:col-span-2 lg:col-span-1">
            <Link
              href={lienDevis(langue)}
              className="flex h-full min-h-[440px] flex-col justify-end rounded-coin bg-rouge p-6 no-underline transition-colors hover:bg-rouge-survol sm:min-h-[300px] md:p-9 lg:min-h-[540px]"
            >
              <span className="titre block text-[clamp(30px,3vw,44px)] leading-[1.02]">{t.autreProjet.titre}</span>
              <span aria-hidden="true" className="my-5 block h-[3px] w-12 bg-white" />
              <span className="block max-w-[540px] text-[16px] leading-[1.6] text-white md:text-[17px]">
                {t.autreProjet.texte}
              </span>
              <span className="mt-6 inline-block text-base font-semibold text-white underline decoration-white decoration-2 underline-offset-[6px]">
                {t.autreProjet.lien}
              </span>
            </Link>
          </li>
        </ul>
      </div>
    </>
  )
}
