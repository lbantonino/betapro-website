import type { ReactNode } from 'react'
import { IMAGES, type CleImage } from '@/content/images'
import type { Langue } from '@/lib/i18n'
import { Photo } from './Photo'

type Props = {
  langue: Langue
  titre: string
  intro?: string
  image?: CleImage
  /** Une photo de Cloudinary à la place d'une image fixe (photo d'un métier). */
  photo?: { publicId: string; alt: string }
  /** Des boutons sous l'introduction. */
  actions?: ReactNode
  /** Une carte posée en bas à droite de la photo. */
  encart?: ReactNode
}

/* Le haut des pages intérieures : titre et introduction, sur une photo
   désaturée quand il y en a une. Avec photo, il prend la hauteur de
   l'écran, comme le haut de l'accueil. */
export function BandeauPage({ langue, titre, intro, image, photo, actions, encart }: Props) {
  const visuel = photo ?? (image ? { publicId: IMAGES[image].publicId, alt: IMAGES[image].alt[langue] } : null)
  const position = image ? IMAGES[image].position : undefined
  const texte = (
    <div>
      <h1 className="titre m-0 text-[clamp(44px,5.6vw,88px)] leading-[0.92]">{titre}</h1>
      <div aria-hidden="true" className="my-7 h-[3px] w-16 bg-rouge md:w-20" />
      {intro && <p className="m-0 max-w-[620px] text-[18px] leading-[1.55] md:text-[20px]">{intro}</p>}
      {actions && <div className="mt-9 flex flex-wrap gap-3">{actions}</div>}
    </div>
  )
  if (!visuel)
    return (
      <div className="marges pt-12 pb-16 md:pt-16">
        <div className="conteneur">{texte}</div>
      </div>
    )
  return (
    <div className="hauteur-heros relative flex flex-col overflow-hidden">
      <Photo
        publicId={visuel.publicId}
        alt={visuel.alt}
        prioritaire
        position={position}
        className="absolute inset-0 h-full w-full object-cover [filter:grayscale(1)_brightness(.5)_contrast(1.1)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,.7)_0%,rgba(0,0,0,0)_70%),linear-gradient(180deg,rgba(0,0,0,.55)_0%,rgba(0,0,0,.42)_7%,rgba(0,0,0,.28)_14%,rgba(0,0,0,.16)_21%,rgba(0,0,0,.07)_28%,rgba(0,0,0,0)_35%,rgba(0,0,0,0)_65%,rgba(0,0,0,.5)_100%)]"
      />
      <div className="marges relative flex flex-1 flex-col pt-32 pb-24 md:pb-16">
        <div className="conteneur flex flex-1 flex-col justify-end gap-10 lg:flex-row lg:items-end lg:justify-between">
          {texte}
          {encart}
        </div>
      </div>
    </div>
  )
}
