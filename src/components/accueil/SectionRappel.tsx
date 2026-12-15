import { envoyerRappel } from '@/app/actions'
import { ENTREPRISE, lienTelephone } from '@/content/entreprise'
import { IMAGES } from '@/content/images'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import { FormulaireRappel } from '../FormulaireRappel'
import { Photo } from '../Photo'

/* « Être rappelé » : photo à gauche, formulaire à droite. Sert sur
   l'accueil et sur la page Contact (variante plus détaillée). */
export function SectionRappel({ langue, variante = 'accueil' }: { langue: Langue; variante?: 'accueil' | 'contact' }) {
  const t = TEXTES[langue]
  const tel = lienTelephone()
  return (
    <section id="rappel" aria-labelledby="titre-rappel" className="marges scroll-mt-6 pb-20 md:pb-28">
      <div className="conteneur flex flex-col border border-bordure md:flex-row">
        <div className="relative min-h-[240px] md:min-h-[520px] md:flex-[4]">
          <Photo
            publicId={IMAGES.rappel.publicId}
            alt={IMAGES.rappel.alt[langue]}
            largeurs={[480, 800, 1200]}
            sizes="(min-width: 768px) 33vw, 100vw"
            position={IMAGES.rappel.position}
            className="absolute inset-0 h-full w-full object-cover [filter:grayscale(.1)]"
          />
        </div>
        <div className="p-6 sm:p-10 md:flex-[8] md:p-14">
          <h2 id="titre-rappel" className="titre-section m-0">
            {t.rappel.titre}
          </h2>
          <p className="mt-4 mb-8 max-w-[560px] text-[17px] leading-[1.6] text-texte-2">{t.rappel.intro}</p>
          <FormulaireRappel langue={langue} variante={variante} action={envoyerRappel} />
          <p className="mt-6 mb-0 text-[15px] text-texte-2">
            {t.formulaire.preferAppeler}{' '}
            {tel ? (
              <a href={tel} className="font-semibold text-white">
                {ENTREPRISE.telephoneAffiche}
              </a>
            ) : (
              <span className="font-semibold text-white">{ENTREPRISE.telephoneAffiche}</span>
            )}
          </p>
        </div>
      </div>
    </section>
  )
}
