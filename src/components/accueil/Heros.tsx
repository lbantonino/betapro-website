import { lienTelephone, telephoneAffiche, type Coordonnees } from '@/content/entreprise'
import type { CleImage } from '@/content/images'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import type { ImagesSite } from '@/lib/photosSite/choix'
import { IconeRappel } from '../Icones'
import { Photo } from '../Photo'

const DIAPOS: CleImage[] = ['heros', 'herosRenover', 'herosFinir']

/* Le haut de l'accueil : toute la hauteur de l'écran, barre du haut comprise, sur
   trois photos en couleur qui se relaient (une maison neuve, une cuisine,
   une salle de bain) ; « Bâtir. Rénover. Finir. » sur trois lignes, centré,
   le trait rouge et les deux phrases dessous. Sur ordinateur, un petit
   bouton rouge mène au rappel, suivi du numéro quand il y en a un ; sur
   téléphone, la barre du bas s'en charge. */
export function Heros({ langue, images, coordonnees }: { langue: Langue; images: ImagesSite; coordonnees: Coordonnees }) {
  const t = TEXTES[langue]
  const tel = lienTelephone(coordonnees)
  return (
    <section data-haut-photo aria-labelledby="titre-heros" className="hauteur-heros relative flex flex-col overflow-hidden">
      <div className="absolute inset-x-0 top-(--barre) bottom-0 overflow-hidden">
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
        className="pointer-events-none absolute inset-0 bg-black/50 bg-[linear-gradient(180deg,rgba(0,0,0,.25)_0%,rgba(0,0,0,0)_28%,rgba(0,0,0,0)_62%,rgba(0,0,0,.55)_100%)]"
      />
      <div className="marges relative flex flex-1 flex-col items-center justify-center pt-[calc(var(--barre)+24px)] pb-28 md:pt-[calc(var(--barre)+40px)] md:pb-16">
        <div className="flex flex-col items-center text-center">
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
          <div aria-hidden="true" className="my-6 h-[3px] w-[72px] bg-rouge md:my-9 md:w-24" />
          <p className="m-0 max-w-[640px] text-[17px] leading-[1.5] text-white/90 md:text-[21px] md:leading-[1.55]">
            {t.accueil.accroche.map((phrase) => (
              <span key={phrase} className="block">
                {phrase}
              </span>
            ))}
          </p>
          <div className="mt-9 hidden flex-wrap items-center justify-center gap-x-5 gap-y-3 md:flex">
            <a
              href="#rappel"
              className="inline-flex min-h-12 items-center gap-2.5 rounded-coin bg-rouge px-[22px] text-base font-semibold text-white no-underline transition-colors hover:bg-rouge-survol"
            >
              <IconeRappel />
              {t.boutons.etreRappele}
            </a>
            {tel && (
              <p className="m-0 text-[15px] text-texte">
                {t.accueil.ouAppelez}{' '}
                <a href={tel} className="font-semibold whitespace-nowrap text-white no-underline hover:underline">
                  {telephoneAffiche(coordonnees)}
                </a>
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
