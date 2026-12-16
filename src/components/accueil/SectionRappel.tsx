import { envoyerRappel } from '@/app/actions'
import { ENTREPRISE, lienTelephone } from '@/content/entreprise'
import { IMAGES } from '@/content/images'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import { FormulaireRappel } from '../FormulaireRappel'
import { IconeTelephone } from '../Icones'
import { Photo } from '../Photo'

/* « Être rappelé » : le formulaire à droite ; à gauche, la photo et les
   quatre étapes d'un chantier, du premier appel à la réception. Sur
   téléphone, le formulaire passe en premier. Sert sur l'accueil et sur la
   page Contact (variante plus détaillée). */
export function SectionRappel({ langue, variante = 'accueil' }: { langue: Langue; variante?: 'accueil' | 'contact' }) {
  const t = TEXTES[langue]
  const tel = lienTelephone()
  return (
    <section id="rappel" aria-labelledby="titre-rappel" className="marges pb-20 md:pb-28">
      <div className="conteneur grid overflow-hidden rounded-coin border border-bordure bg-surface md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="p-6 sm:p-10 md:order-2 lg:p-14">
          <h2 id="titre-rappel" className="titre-section m-0">
            {t.rappel.titre}
          </h2>
          <p className="mt-4 mb-0 max-w-[560px] text-[17px] leading-[1.6] text-texte-2">{t.rappel.intro}</p>
          <FormulaireRappel langue={langue} variante={variante} action={envoyerRappel} />
          <p className="mt-8 mb-0 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-bordure pt-6 text-[15px] text-texte-2">
            {t.formulaire.preferAppeler}
            {tel ? (
              <a
                href={tel}
                className="inline-flex items-center gap-2 font-semibold text-white no-underline hover:underline"
              >
                <IconeTelephone className="size-4" />
                {ENTREPRISE.telephoneAffiche}
              </a>
            ) : (
              <span className="font-semibold text-white">{ENTREPRISE.telephoneAffiche}</span>
            )}
          </p>
        </div>

        <div className="relative flex min-h-[520px] flex-col justify-end md:order-1">
          <Photo
            publicId={IMAGES.rappel.publicId}
            alt={IMAGES.rappel.alt[langue]}
            largeurs={[480, 800, 1200]}
            sizes="(min-width: 768px) 42vw, 100vw"
            position={IMAGES.rappel.position}
            className="absolute inset-0 h-full w-full object-cover [filter:grayscale(.6)_brightness(.75)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.05)_0%,rgba(0,0,0,.55)_40%,rgba(0,0,0,.92)_100%)]"
          />
          <div className="relative p-6 sm:p-10 lg:p-12">
            <p id={`etapes-${variante}`} className="titre m-0 text-[22px] leading-tight tracking-[0.02em]">
              {t.rappel.etapesTitre}
            </p>
            <ol aria-labelledby={`etapes-${variante}`} className="m-0 mt-6 grid list-none gap-5 p-0">
              {t.rappel.etapes.map((etape, i) => (
                <li key={etape.titre} className="grid grid-cols-[32px_minmax(0,1fr)] gap-4">
                  <span
                    aria-hidden="true"
                    className="titre flex size-8 items-center justify-center rounded-coin bg-rouge text-[17px] leading-none"
                  >
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="titre m-0 text-[19px] leading-tight">{etape.titre}</h3>
                    <p className="mt-1 mb-0 text-[15px] leading-[1.5] text-texte">{etape.texte}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  )
}
