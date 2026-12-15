import { IMAGES } from '@/content/images'
import { metierParId } from '@/content/metiers'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import { Photo } from '../Photo'

/* La rénovation complète, mise à part : c'est elle qui réunit tous les
   métiers. Grande photo à gauche, texte et bouton à droite. */
export function RenovationComplete({ langue }: { langue: Langue }) {
  const t = TEXTES[langue]
  const metier = metierParId('renovation-complete')
  return (
    <div className="mt-12 flex flex-col bg-surface md:mt-[72px] md:flex-row">
      <div className="relative min-h-[280px] md:min-h-[460px] md:flex-[7]">
        <Photo
          publicId={IMAGES.renovationComplete.publicId}
          alt={IMAGES.renovationComplete.alt[langue]}
          largeurs={[640, 960, 1280, 1600]}
          sizes="(min-width: 768px) 58vw, 100vw"
          className="absolute inset-0 h-full w-full object-cover [filter:grayscale(.4)_brightness(.85)]"
        />
      </div>
      <div className="flex flex-col justify-center p-8 md:flex-[5] md:p-14">
        <h3 className="titre m-0 text-[clamp(32px,3vw,40px)] leading-[1.05]">{metier.nom[langue]}</h3>
        <div aria-hidden="true" className="my-6 h-[3px] w-16 bg-rouge" />
        <p className="m-0 text-[17px] leading-[1.6] text-texte-2">{metier.intro[langue]}</p>
        <a
          href="#rappel"
          className="mt-8 inline-flex min-h-12 items-center self-start border border-rouge px-6 text-base font-semibold text-white no-underline transition-colors hover:bg-rouge"
        >
          {t.boutons.parlerProjet}
        </a>
      </div>
    </div>
  )
}
