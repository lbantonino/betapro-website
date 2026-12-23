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

/* Une photo entière (souvent 4:3, parfois 3:2) recadrée par le navigateur
   dans une case plus étroite qu'elle est agrandie pour en remplir la hauteur :
   dans une tuile carrée, il faut une photo 1,5 fois plus large que la case
   pour rester nette. */
const FACTEUR_CASE_ETROITE = 1.5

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
  /* Les largeurs annoncées au navigateur restent celles de la case ; seules
     les photos demandées à Cloudinary sont plus larges. */
  const facteur = sansRecadrage && ratio !== undefined && ratio < 4 / 3 ? FACTEUR_CASE_ETROITE : 1
  return (
    // eslint-disable-next-line @next/next/no-img-element -- images optimisées par Cloudinary
    <img
      src={urlImage(publicId, { largeur: Math.round(plusGrande * facteur), hauteur, sansRecadrage })}
      srcSet={srcSetImage(publicId, largeurs, sansRecadrage ? undefined : ratio, sansRecadrage, facteur)}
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
