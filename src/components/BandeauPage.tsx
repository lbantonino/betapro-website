import type { ReactNode } from 'react'
import type { CleImage } from '@/content/images'
import type { Langue } from '@/lib/i18n'
import type { ImagesSite } from '@/lib/photosSite/choix'
import { Photo } from './Photo'

type Props = {
  langue: Langue
  titre: string
  intro?: string
  /** Les photos fixes du site, et celle de ce haut de page. */
  images: ImagesSite
  image?: CleImage
  /** Des boutons sous l'introduction. */
  actions?: ReactNode
  /** Une carte, son texte aligné à gauche : sous les boutons sur téléphone et
      tablette, à droite du titre sur ordinateur. */
  encart?: ReactNode
}

const OMBRE = '[text-shadow:0_1px_3px_rgba(0,0,0,.55),0_0_26px_rgba(0,0,0,.65)]'

/* Le haut des pages intérieures : titre, trait rouge, introduction et
   boutons, centrés, sur une photo désaturée quand il y en a une. Avec
   photo, il prend la hauteur de l'écran, barre du haut comprise, comme
   l'accueil, et le bloc est au milieu ; une ombre légère détache le titre
   et l'introduction d'une photo claire. Avec une carte (les coordonnées sur
   Contact) : sur ordinateur, le texte passe à gauche et la carte à droite,
   pour que tout tienne dans l'écran d'un portable ; sinon, elle vient
   dessous. */
export function BandeauPage({ langue, titre, intro, images, image, actions, encart }: Props) {
  const fixe = image ? images[image] : null
  const visuel = fixe ? { publicId: fixe.publicId, alt: fixe.alt[langue] } : null
  const position = fixe?.position
  const ombre = visuel ? OMBRE : ''
  const texte = (
    <div className={`flex flex-col items-center text-center ${encart ? 'lg:items-start lg:text-left' : ''}`}>
      <h1 className={`titre m-0 text-[clamp(44px,5.6vw,88px)] leading-[0.92] ${ombre}`}>{titre}</h1>
      <div aria-hidden="true" className="my-7 h-[3px] w-16 bg-rouge md:w-20" />
      {intro && <p className={`m-0 max-w-[620px] text-[18px] leading-[1.55] md:text-[20px] ${ombre}`}>{intro}</p>}
      {actions && (
        <div className={`mt-9 flex flex-wrap justify-center gap-3 ${encart ? 'lg:justify-start' : ''}`}>{actions}</div>
      )}
    </div>
  )
  if (!visuel)
    return (
      <div className="marges pt-[calc(var(--barre)+48px)] pb-16 md:pt-[calc(var(--barre)+64px)]">
        <div className="conteneur">{texte}</div>
      </div>
    )
  return (
    <div className="hauteur-heros relative flex flex-col overflow-hidden">
      <div className="absolute inset-x-0 top-(--barre) bottom-0">
        <Photo
          publicId={visuel.publicId}
          alt={visuel.alt}
          prioritaire
          position={position}
          className="absolute inset-0 h-full w-full object-cover [filter:grayscale(1)_brightness(.5)_contrast(1.1)]"
        />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.2)_0%,rgba(0,0,0,0)_30%,rgba(0,0,0,0)_65%,rgba(0,0,0,.5)_100%)]"
      />
      <div
        className={`marges relative flex flex-1 flex-col pt-[calc(var(--barre)+24px)] pb-28 md:pt-[calc(var(--barre)+40px)] md:pb-16 ${
          encart ? 'lg:pt-[calc(var(--barre)+24px)] lg:pb-6' : ''
        }`}
      >
        <div
          className={`conteneur flex flex-1 flex-col items-center justify-center gap-10 ${
            encart ? 'lg:flex-row lg:justify-between lg:gap-16' : ''
          }`}
        >
          {texte}
          {encart && <div className="w-full max-w-[420px] text-left">{encart}</div>}
        </div>
      </div>
    </div>
  )
}
