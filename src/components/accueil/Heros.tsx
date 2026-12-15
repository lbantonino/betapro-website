import { ENTREPRISE, lienTelephone } from '@/content/entreprise'
import { IMAGES } from '@/content/images'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import { Photo } from '../Photo'

/* Le haut de l'accueil : photo de chantier, « Bâtir. Rénover. Finir. »
   et le bloc rouge qui mène au rappel. */
export function Heros({ langue }: { langue: Langue }) {
  const t = TEXTES[langue]
  const tel = lienTelephone()
  return (
    <section className="relative flex min-h-[680px] items-end overflow-hidden md:h-[860px]">
      <Photo
        publicId={IMAGES.heros.publicId}
        alt={IMAGES.heros.alt[langue]}
        prioritaire
        largeurs={[640, 960, 1440, 1920, 2560]}
        className="absolute inset-0 h-full w-full object-cover [filter:grayscale(1)_brightness(.5)_contrast(1.1)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,.7)_0%,rgba(0,0,0,0)_70%)]"
      />
      <div className="marges relative w-full pt-36 pb-12 md:pb-[72px]">
        <div className="conteneur flex flex-wrap items-end justify-between gap-10">
          <div>
            <h1 className="titre m-0 text-[clamp(48px,5.4vw,78px)] leading-[0.95]">
              {t.accueil.titre.map((mot, i) => (
                <span key={mot} className="block">
                  {mot}
                  {i < t.accueil.titre.length - 1 && ' '}
                </span>
              ))}
            </h1>
            <div aria-hidden="true" className="my-8 h-[3px] w-16 bg-rouge" />
            <p className="m-0 max-w-[500px] text-[19px] leading-[1.55]">{t.accueil.accroche}</p>
          </div>
          <div className="w-full bg-rouge p-8 sm:w-[380px]">
            <p className="titre m-0 text-[26px] leading-[1.1]">{t.accueil.blocRouge}</p>
            <a
              href="#rappel"
              className="mt-6 flex min-h-[52px] items-center justify-center bg-noir text-base font-semibold text-white no-underline transition-colors hover:bg-surface"
            >
              {t.boutons.choisirMoment}
            </a>
            <p className="mt-3.5 mb-0 text-center text-[15px] text-white">
              {t.accueil.ouAppelez}{' '}
              {tel ? (
                <a href={tel} className="font-semibold text-white">
                  {ENTREPRISE.telephoneAffiche}
                </a>
              ) : (
                ENTREPRISE.telephoneAffiche
              )}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
