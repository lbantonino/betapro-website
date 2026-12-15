import { srcSetImage, urlImage } from '@/lib/photos/url'

type Props = {
  publicId: string
  alt: string
  /** Les largeurs proposées au navigateur, en pixels. */
  largeurs?: number[]
  /** Le rapport largeur sur hauteur du recadrage ; sans lui, la photo garde le sien. */
  ratio?: number
  sizes?: string
  className?: string
  /** Une photo du haut de page : chargée tout de suite, en priorité. */
  prioritaire?: boolean
  position?: string
}

/* Une photo servie par Cloudinary : format, qualité et taille adaptés à
   l'écran. Un simple <img>, sans l'optimiseur payant de l'hébergeur. */
export function Photo({
  publicId,
  alt,
  largeurs = [480, 800, 1200, 1600],
  ratio,
  sizes = '100vw',
  className,
  prioritaire = false,
  position,
}: Props) {
  const plusGrande = Math.max(...largeurs)
  return (
    // eslint-disable-next-line @next/next/no-img-element -- images optimisées par Cloudinary
    <img
      src={urlImage(publicId, { largeur: plusGrande, hauteur: ratio ? Math.round(plusGrande / ratio) : undefined })}
      srcSet={srcSetImage(publicId, largeurs, ratio)}
      sizes={sizes}
      alt={alt}
      className={className}
      style={position ? { objectPosition: position } : undefined}
      loading={prioritaire ? undefined : 'lazy'}
      fetchPriority={prioritaire ? 'high' : undefined}
      decoding="async"
    />
  )
}
