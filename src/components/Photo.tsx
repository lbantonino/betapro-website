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
  /** Le point de la photo à garder au centre (object-position). Avec lui, Cloudinary ne
      recadre pas : la photo arrive entière et le navigateur la recadre. */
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
  /* Avec une position, pas de recadrage chez Cloudinary (il centrerait sur le
     sujet et ignorerait le choix du client) ; le rapport de la case est gardé en
     CSS pour qu'une photo remplacée ne change jamais la mise en page. */
  const sansRecadrage = Boolean(position)
  const hauteur = ratio && !sansRecadrage ? Math.round(plusGrande / ratio) : undefined
  return (
    // eslint-disable-next-line @next/next/no-img-element -- images optimisées par Cloudinary
    <img
      src={urlImage(publicId, { largeur: plusGrande, hauteur, sansRecadrage })}
      srcSet={srcSetImage(publicId, largeurs, sansRecadrage ? undefined : ratio, sansRecadrage)}
      sizes={sizes}
      alt={alt}
      className={className}
      style={position ? { objectFit: 'cover', objectPosition: position, aspectRatio: ratio } : undefined}
      loading={prioritaire ? undefined : 'lazy'}
      fetchPriority={prioritaire ? 'high' : undefined}
      decoding="async"
    />
  )
}
