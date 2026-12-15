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
}

/* Le haut des pages intérieures : titre et introduction, sur une photo
   désaturée quand il y en a une. */
export function BandeauPage({ langue, titre, intro, image, photo }: Props) {
  const visuel = photo ?? (image ? { publicId: IMAGES[image].publicId, alt: IMAGES[image].alt[langue] } : null)
  const position = image ? IMAGES[image].position : undefined
  const texte = (
    <div className="conteneur">
      <h1 className="titre m-0 text-[clamp(40px,4.6vw,64px)] leading-[0.95]">{titre}</h1>
      <div aria-hidden="true" className="my-7 h-[3px] w-16 bg-rouge" />
      {intro && <p className="m-0 max-w-[620px] text-[19px] leading-[1.55]">{intro}</p>}
    </div>
  )
  if (!visuel) return <div className="marges pt-20 pb-16 md:pt-28">{texte}</div>
  return (
    <div className="relative flex min-h-[520px] items-end overflow-hidden md:min-h-[560px]">
      <Photo
        publicId={visuel.publicId}
        alt={visuel.alt}
        prioritaire
        position={position}
        className="absolute inset-0 h-full w-full object-cover [filter:grayscale(1)_brightness(.5)_contrast(1.1)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,.7)_0%,rgba(0,0,0,0)_70%)]"
      />
      <div className="marges relative w-full pt-36 pb-16">{texte}</div>
    </div>
  )
}
