import { envoyerRappel } from '@/app/actions'
import { lienTelephone, telephoneAffiche, type Coordonnees } from '@/content/entreprise'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import type { ImagesSite } from '@/lib/photosSite/choix'
import { FormulaireRappel } from '../FormulaireRappel'
import { IconeTelephone } from '../Icones'
import { Photo } from '../Photo'

/* « Être rappelé » : tout le bloc est posé sur une photo. En haut, les
   quatre étapes d'un chantier en frise, du premier appel à la réception ;
   en dessous, le formulaire à droite, la photo laissée visible à gauche.
   Le voile sombre s'épaissit là où il y a du texte. Sur téléphone, le
   voile est uniforme. Sert sur l'accueil, les pages métier et la page
   Contact (variante plus détaillée). */
export function SectionRappel({
  langue,
  images,
  coordonnees,
  variante = 'accueil',
}: {
  langue: Langue
  images: ImagesSite
  coordonnees: Coordonnees
  variante?: 'accueil' | 'contact'
}) {
  const t = TEXTES[langue]
  const tel = lienTelephone(coordonnees)
  const etapes = t.rappel.etapes
  return (
    <section id="rappel" aria-labelledby="titre-rappel" className="marges pb-20 md:pb-28">
      <div className="conteneur relative overflow-hidden rounded-coin">
        <Photo
          publicId={images.rappel.publicId}
          alt={images.rappel.alt[langue]}
          largeurs={[640, 960, 1280, 1920]}
          sizes="(min-width: 1280px) 1280px, 100vw"
          position={images.rappel.position}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-black/80 md:bg-transparent md:bg-[linear-gradient(180deg,rgba(0,0,0,.82)_0%,rgba(0,0,0,.5)_22%,rgba(0,0,0,0)_40%),linear-gradient(90deg,rgba(0,0,0,.2)_0%,rgba(0,0,0,.45)_30%,rgba(0,0,0,.88)_46%,rgba(0,0,0,.9)_100%)]"
        />
        <div className="relative px-6 py-8 sm:px-10 lg:px-14 lg:py-10">
          <p id={`etapes-${variante}`} className="titre m-0 text-[20px] leading-tight tracking-[0.02em] text-texte-2">
            {t.rappel.etapesTitre}
          </p>
          <ol
            aria-labelledby={`etapes-${variante}`}
            className="m-0 mt-6 grid list-none grid-cols-1 gap-x-8 gap-y-7 p-0 sm:grid-cols-2 lg:grid-cols-4 lg:gap-x-0"
          >
            {etapes.map((etape, i) => (
              <li key={etape.titre} className="grid grid-cols-[36px_minmax(0,1fr)] gap-x-4 lg:block">
                <div className="flex items-center self-start">
                  <span
                    aria-hidden="true"
                    className="titre flex size-9 shrink-0 items-center justify-center rounded-coin bg-rouge text-[18px] leading-none"
                  >
                    {i + 1}
                  </span>
                  {i < etapes.length - 1 && (
                    <span aria-hidden="true" className="ml-4 hidden h-px flex-1 bg-bordure-champ lg:block" />
                  )}
                </div>
                <div className="lg:mt-5 lg:pr-8">
                  <h3 className="titre m-0 text-[20px] leading-tight">{etape.titre}</h3>
                  <p className="mt-1.5 mb-0 text-[15px] leading-[1.5] text-texte-2">{etape.texte}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="relative grid md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="p-6 sm:p-10 md:col-start-2 lg:p-14">
            <h2 id="titre-rappel" className="titre-section m-0">
              {t.rappel.titre}
            </h2>
            <p className="mt-4 mb-0 max-w-[560px] text-[17px] leading-[1.6] text-texte-2">{t.rappel.intro}</p>
            <FormulaireRappel langue={langue} coordonnees={coordonnees} variante={variante} action={envoyerRappel} />
            <p className="mt-8 mb-0 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/15 pt-6 text-[15px] text-texte-2">
              {t.formulaire.preferAppeler}
              {tel ? (
                <a
                  href={tel}
                  className="inline-flex items-center gap-2 font-semibold text-white no-underline hover:underline"
                >
                  <IconeTelephone className="size-4" />
                  {telephoneAffiche(coordonnees)}
                </a>
              ) : (
                <span className="font-semibold text-white">{telephoneAffiche(coordonnees)}</span>
              )}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
