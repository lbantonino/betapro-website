import { SectionRappel } from '@/components/accueil/SectionRappel'
import { BandeauPage } from '@/components/BandeauPage'
import { ChantiersMetier } from '@/components/ChantiersMetier'
import { metierParId, type MetierId } from '@/content/metiers'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import { MINIMUM_CHANTIERS, photoDuMetier } from '@/lib/photos/selection'
import type { Photo as PhotoSite } from '@/lib/photos/types'

/* La page d'un métier : bandeau, un paragraphe qui explique le métier, ce
   qui est compris, les chantiers de ce métier (à partir de 3 photos
   publiées), le rappel. Les questions fréquentes sont sur l'accueil. */
export function VueMetier({ langue, metier: id, photos }: { langue: Langue; metier: MetierId; photos: PhotoSite[] }) {
  const t = TEXTES[langue]
  const metier = metierParId(id)
  const enTete = photoDuMetier(photos, id)
  const chantiers = photos.filter((photo) => photo.metier === id)
  return (
    <>
      <BandeauPage
        langue={langue}
        titre={metier.nom[langue]}
        intro={metier.intro[langue]}
        image={enTete ? undefined : metier.image}
        photo={enTete ? { publicId: enTete.publicId, alt: enTete.legende[langue] } : undefined}
      />

      <section aria-labelledby="titre-service" className="marges pt-20 md:pt-28">
        <div className="conteneur grid gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-10">
          <h2 id="titre-service" className="titre-section m-0">
            {t.metier.service}
          </h2>
          <p className="m-0 max-w-[720px] text-[18px] leading-[1.7] text-texte md:text-[20px]">
            {metier.description[langue]}
          </p>
        </div>
      </section>

      <section aria-labelledby="titre-compris" className="marges py-20 md:py-28">
        <div className="conteneur grid gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <h2 id="titre-compris" className="titre-section m-0">
            {t.metier.compris}
          </h2>
          <ul className="m-0 grid list-none gap-0 p-0">
            {metier.compris[langue].map((point) => (
              <li key={point} className="flex gap-5 border-t border-bordure py-5 text-[17px] leading-[1.55] last:border-b">
                <span aria-hidden="true" className="mt-[11px] h-[3px] w-4 shrink-0 bg-rouge" />
                {point}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {chantiers.length >= MINIMUM_CHANTIERS && (
        <section aria-labelledby="titre-chantiers" className="marges pb-20 md:pb-28">
          <div className="conteneur">
            <h2 id="titre-chantiers" className="titre-section m-0 mb-10 md:mb-12">
              {t.metier.photos}
            </h2>
            <ChantiersMetier langue={langue} photos={chantiers} />
          </div>
        </section>
      )}

      <SectionRappel langue={langue} variante="contact" />
    </>
  )
}
