import Link from 'next/link'
import type { Metier } from '@/content/metiers'
import type { Langue } from '@/lib/i18n'
import type { ImagesSite } from '@/lib/photosSite/choix'
import { chemin } from '@/lib/routes'
import { Photo } from './Photo'

type Props = { metier: Metier; langue: Langue; images: ImagesSite; sizes: string; className?: string }

/* Un petit carré par métier : sa photo, son nom en bas, et le lien vers
   sa page. Sert dans le sous-menu des services et dans la carte « Un seul
   service » de l'accueil. Rendu côté serveur : la photo a besoin du nom du
   compte Cloudinary. */
export function VignetteMetier({ metier, langue, images, sizes, className = '' }: Props) {
  const image = images[metier.image]
  return (
    <Link
      href={chemin('metier', langue, metier.id)}
      className={`group/vignette relative block overflow-hidden bg-white/5 no-underline ${className}`}
    >
      <Photo
        publicId={image.publicId}
        alt=""
        largeurs={[240, 400]}
        sizes={sizes}
        position={image.position}
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out motion-safe:group-hover/vignette:scale-105"
      />
      <span
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0)_30%,rgba(0,0,0,.85)_100%)] transition-opacity duration-300 group-hover/vignette:opacity-80"
      />
      <span className="titre absolute inset-x-0 bottom-0 p-3 text-[15px] leading-[1.05] tracking-[0.02em]">
        {metier.nom[langue]}
      </span>
    </Link>
  )
}
