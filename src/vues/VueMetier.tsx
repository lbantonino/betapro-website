import { SectionRappel } from '@/components/accueil/SectionRappel'
import type { Coordonnees } from '@/content/entreprise'
import { BandeauPage } from '@/components/BandeauPage'
import { ChantiersMetier } from '@/components/ChantiersMetier'
import { metierParId, type MetierId } from '@/content/metiers'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import { MINIMUM_CHANTIERS, pourService } from '@/lib/photos/selection'
import type { Photo as PhotoSite } from '@/lib/photos/types'
import type { ImagesSite } from '@/lib/photosSite/choix'

/** Coupe un texte après sa première phrase : [la phrase, la suite]. */
export function premierePhrase(texte: string): [string, string] {
  const fin = texte.search(/[.!?]\s/)
  if (fin < 0) return [texte, '']
  return [texte.slice(0, fin + 1), texte.slice(fin + 1).trim()]
}

/* La page d'un métier : bandeau ; le service, sa première phrase en blanc,
   et à côté ce qui est compris dans un bloc rouge ; les chantiers de ce
   métier, « Nos réalisations en toiture » (à partir de 3 photos publiées) ;
   le rappel. Les questions fréquentes sont sur l'accueil. */
export function VueMetier({
  langue,
  metier: id,
  photos,
  images,
  coordonnees,
}: {
  langue: Langue
  metier: MetierId
  photos: PhotoSite[]
  images: ImagesSite
  coordonnees: Coordonnees
}) {
  const t = TEXTES[langue]
  const metier = metierParId(id)
  const chantiers = pourService(photos, id)
  const [accroche, suite] = premierePhrase(metier.description[langue])
  return (
    <>
      <BandeauPage
        langue={langue}
        titre={metier.nom[langue]}
        intro={metier.intro[langue]}
        images={images}
        image={metier.image}
      />

      <section aria-labelledby="titre-service" className="marges py-20 md:py-28">
        <div className="conteneur grid items-start gap-11 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-[72px]">
          <div>
            <h2 id="titre-service" className="titre-section m-0 mb-7 text-center md:text-left">
              {t.metier.service}
            </h2>
            <p className="m-0 max-w-[660px] text-[17px] leading-[1.75] text-texte md:text-[19px]">
              <span className="mb-4 block text-[21px] leading-[1.5] text-white md:text-[24px]">{accroche}</span> {suite}
            </p>
          </div>
          <div className="rounded-coin bg-rouge px-[22px] pt-7 pb-3 md:px-10 md:pt-10 md:pb-5">
            <h2 id="titre-compris" className="titre m-0 mb-[18px] text-[28px] leading-none md:text-[32px]">
              {t.metier.compris}
            </h2>
            <ul aria-labelledby="titre-compris" className="m-0 list-none p-0">
              {metier.compris[langue].map((point) => (
                <li
                  key={point}
                  className="flex gap-4 border-t border-white/25 py-[17px] text-[17px] leading-[1.45] font-medium text-white md:text-[18px]"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    width="22"
                    height="22"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    strokeLinecap="square"
                    className="mt-px shrink-0"
                  >
                    <path d="M4 12.5l5 5L20 6.5" />
                  </svg>
                  {point}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {chantiers.length >= MINIMUM_CHANTIERS && (
        <section aria-labelledby="titre-chantiers" className="marges pb-20 md:pb-28">
          <div className="conteneur">
            <h2 id="titre-chantiers" className="titre-section m-0 mb-10 text-center md:mb-12 md:text-left">
              {t.metier.realisationsEn} {metier.nom[langue].toLowerCase()}
            </h2>
            <ChantiersMetier langue={langue} photos={chantiers} />
          </div>
        </section>
      )}

      <SectionRappel langue={langue} images={images} coordonnees={coordonnees} variante="contact" />
    </>
  )
}
