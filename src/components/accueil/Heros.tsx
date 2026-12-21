import { lienTelephone, telephoneAffiche, type Coordonnees } from '@/content/entreprise'
import type { CleImage } from '@/content/images'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import type { ImagesSite } from '@/lib/photosSite/choix'
import { IconeRappel } from '../Icones'
import { Photo } from '../Photo'

const DIAPOS: CleImage[] = ['heros', 'herosRenover', 'herosFinir']

/* Le haut de l'accueil : toute la hauteur de l'écran, sur trois photos en
   couleur qui se relaient (une maison neuve, une cuisine, une salle de
   bain) ; « Bâtir. Rénover. Finir. » sur trois lignes, aligné à gauche et
   centré en hauteur, et, en bas à droite, une carte en verre fumé qui mène
   au rappel. */
export function Heros({ langue, images, coordonnees }: { langue: Langue; images: ImagesSite; coordonnees: Coordonnees }) {
  const t = TEXTES[langue]
  const tel = lienTelephone(coordonnees)
  return (
    <section aria-labelledby="titre-heros" className="hauteur-heros relative flex flex-col overflow-hidden">
      <div className="absolute inset-0 overflow-hidden">
        {DIAPOS.map((cle, i) => (
          <Photo
            key={cle}
            publicId={images[cle].publicId}
            alt={i === 0 ? images[cle].alt[langue] : ''}
            prioritaire={i === 0}
            largeurs={[640, 960, 1440, 1920, 2560]}
            position={images[cle].position}
            className="diapo-heros absolute inset-0 h-full w-full object-cover"
          />
        ))}
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-black/45 md:bg-[linear-gradient(90deg,rgba(0,0,0,.78)_0%,rgba(0,0,0,.55)_35%,rgba(0,0,0,.12)_68%,rgba(0,0,0,0)_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.62)_0%,rgba(0,0,0,.48)_7%,rgba(0,0,0,.32)_14%,rgba(0,0,0,.18)_21%,rgba(0,0,0,.08)_28%,rgba(0,0,0,0)_35%,rgba(0,0,0,0)_62%,rgba(0,0,0,.6)_100%)]"
      />
      <div className="marges relative flex flex-1 flex-col pt-24 pb-20 md:pt-32 md:pb-10">
        <div className="conteneur relative flex flex-1 flex-col gap-8 md:gap-10">
          <div className="flex flex-1 flex-col items-start justify-center">
            <h1
              id="titre-heros"
              className="titre m-0 text-[clamp(52px,6.4vw,116px)] leading-[0.9] font-bold tracking-[0.01em] [text-shadow:0_2px_30px_rgba(0,0,0,.35)]"
            >
              {t.accueil.titre.map((mot, i) => (
                <span key={mot} className="block">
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

          <div className="w-full rounded-coin bg-black/60 p-5 backdrop-blur-md sm:ml-auto sm:max-w-[360px] sm:p-6 lg:absolute lg:right-0 lg:bottom-0">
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
                  {telephoneAffiche(coordonnees)}
                </a>
              ) : (
                telephoneAffiche(coordonnees)
              )}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
