import { ENTREPRISE, lienTelephone } from '@/content/entreprise'
import { IMAGES } from '@/content/images'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import { IconeRappel } from '../Icones'
import { Photo } from '../Photo'

/* Le haut de l'accueil : toute la hauteur de l'écran, « Bâtir. Rénover.
   Finir. » en grand au centre de la photo, et, à droite, une carte en
   verre fumé (la matière de l'en-tête) qui mène au rappel. */
export function Heros({ langue }: { langue: Langue }) {
  const t = TEXTES[langue]
  const tel = lienTelephone()
  return (
    <section aria-labelledby="titre-heros" className="hauteur-heros relative flex flex-col overflow-hidden">
      <Photo
        publicId={IMAGES.heros.publicId}
        alt={IMAGES.heros.alt[langue]}
        prioritaire
        largeurs={[640, 960, 1440, 1920, 2560]}
        className="absolute inset-0 h-full w-full object-cover [filter:grayscale(1)_brightness(.5)_contrast(1.1)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_50%_48%,rgba(0,0,0,.5)_0%,rgba(0,0,0,0)_100%),linear-gradient(180deg,rgba(0,0,0,.35)_0%,rgba(0,0,0,0)_30%,rgba(0,0,0,0)_60%,rgba(0,0,0,.65)_100%)]"
      />
      <div className="marges relative flex flex-1 flex-col pt-24 pb-20 md:pt-32 md:pb-10">
        <div className="conteneur relative flex flex-1 flex-col gap-8 md:gap-10">
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <h1
              id="titre-heros"
              className="titre m-0 text-[clamp(54px,8.4vw,150px)] leading-[0.88] tracking-[0.005em] [text-shadow:0_2px_30px_rgba(0,0,0,.35)]"
            >
              {t.accueil.titre.map((mot, i) => (
                <span key={mot} className="block md:inline">
                  {mot}
                  {i < t.accueil.titre.length - 1 && ' '}
                </span>
              ))}
            </h1>
            <div aria-hidden="true" className="my-6 h-[3px] w-20 bg-rouge md:my-9 md:w-24" />
            <p className="m-0 max-w-[640px] text-[17px] leading-[1.5] text-white/90 md:text-[21px] md:leading-[1.55]">
              {t.accueil.accroche.map((phrase) => (
                <span key={phrase} className="block">
                  {phrase}
                </span>
              ))}
            </p>
          </div>

          <div className="w-full rounded-coin border border-white/10 bg-black/60 p-5 backdrop-blur-md sm:ml-auto sm:max-w-[360px] sm:p-6 lg:absolute lg:right-0 lg:bottom-0">
            <p className="titre m-0 text-[26px] leading-none">{t.accueil.ctaTitre}</p>
            <p className="mt-2 mb-0 text-[15px] leading-[1.5] text-texte">{t.accueil.ctaTexte}</p>
            <a
              href="#rappel"
              className="mt-5 flex min-h-12 items-center justify-center gap-2.5 rounded-coin bg-rouge text-base font-semibold text-white no-underline transition-colors hover:bg-rouge-survol"
            >
              <IconeRappel />
              {t.boutons.choisirMoment}
            </a>
            <p className="mt-3 mb-0 text-center text-[14px] text-texte-2">
              {t.accueil.ouAppelez}{' '}
              {tel ? (
                <a href={tel} className="font-semibold whitespace-nowrap text-white no-underline hover:underline">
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
