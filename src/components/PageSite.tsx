import { TEXTES } from '@/content/textes'
import type { Coordonnees } from '@/content/entreprise'
import type { ImagesSite } from '@/lib/photosSite/choix'
import { BarreMobile } from './BarreMobile'
import { EnTete } from './EnTete'
import type { ContextePage } from './liens'
import { PiedDePage } from './PiedDePage'

type Props = ContextePage & {
  /** La page commence par une photo : l'en-tête flotte dessus. Sinon, un
      espace de sa hauteur garde le titre visible sous lui. */
  surPhoto: boolean
  galerieVisible: boolean
  /** Les photos fixes du site : celles du menu des services. */
  images: ImagesSite
  /** Les coordonnées de l'entreprise : pied de page et barre mobile. */
  coordonnees: Coordonnees
  children: React.ReactNode
}

/* Le cadre de chaque page : lien d'évitement, en-tête, contenu, pied de
   page et barre mobile. Sur téléphone, une marge en bas laisse la place
   à la barre fixe. */
export function PageSite({ langue, page, metier, surPhoto, galerieVisible, images, coordonnees, children }: Props) {
  return (
    <>
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:bg-white focus:px-4 focus:py-3 focus:text-black"
      >
        {TEXTES[langue].lienEvitement}
      </a>
      <EnTete langue={langue} page={page} metier={metier} galerieVisible={galerieVisible} images={images} />
      <main id="contenu">
        {!surPhoto && <div aria-hidden="true" className="h-20 md:h-32" />}
        {children}
      </main>
      <PiedDePage langue={langue} page={page} metier={metier} galerieVisible={galerieVisible} coordonnees={coordonnees} />
      <div aria-hidden="true" className="h-16 md:hidden" />
      <BarreMobile langue={langue} coordonnees={coordonnees} />
    </>
  )
}
