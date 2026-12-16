import { SectionRappel } from '@/components/accueil/SectionRappel'
import { BandeauPage } from '@/components/BandeauPage'
import { Photo } from '@/components/Photo'
import { metierParId, type MetierId } from '@/content/metiers'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import { MINIMUM_CHANTIERS, photoDuMetier } from '@/lib/photos/selection'
import type { Photo as PhotoSite } from '@/lib/photos/types'

/* La page d'un métier : bandeau, ce qui est compris, les chantiers de ce
   métier (à partir de 3 photos publiées), les questions fréquentes, le
   rappel. */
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
        <section aria-labelledby="titre-chantiers" className="marges bg-surface py-20 md:py-28">
          <div className="conteneur">
            <h2 id="titre-chantiers" className="titre-section m-0 mb-10 md:mb-12">
              {t.metier.photos}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {chantiers.map((photo) => (
                <figure key={photo.publicId} className="m-0">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-coin">
                    <Photo
                      publicId={photo.publicId}
                      alt={photo.legende[langue]}
                      ratio={4 / 3}
                      largeurs={[400, 640, 960]}
                      sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                      className="absolute inset-0 h-full w-full object-cover [filter:grayscale(.15)]"
                    />
                  </div>
                  <figcaption className="pt-4">
                    <span className="titre block text-[22px] leading-tight">{photo.titre[langue]}</span>
                    <span className="mt-1.5 block text-[15px] leading-[1.5] text-texte-2">{photo.legende[langue]}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      <section aria-labelledby="titre-questions" className="marges py-20 md:py-28">
        <div className="conteneur grid gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <h2 id="titre-questions" className="titre-section m-0">
            {t.metier.questions}
          </h2>
          <div>
            {metier.faq[langue].map((q) => (
              <details key={q.question} className="group border-t border-bordure last:border-b">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-6 py-5 text-[18px] font-semibold [&::-webkit-details-marker]:hidden">
                  {q.question}
                  <span aria-hidden="true" className="relative h-4 w-4 shrink-0">
                    <span className="absolute top-[7px] left-0 h-0.5 w-4 bg-rouge" />
                    <span className="absolute top-0 left-[7px] h-4 w-0.5 bg-rouge transition-transform duration-200 group-open:scale-y-0" />
                  </span>
                </summary>
                <p className="m-0 max-w-[640px] pb-6 text-[17px] leading-[1.6] text-texte-2">{q.reponse}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <SectionRappel langue={langue} variante="contact" />
    </>
  )
}
