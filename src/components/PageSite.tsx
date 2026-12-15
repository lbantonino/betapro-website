import { TEXTES } from '@/content/textes'
import { BarreMobile } from './BarreMobile'
import { EnTete } from './EnTete'
import type { ContextePage } from './liens'
import { PiedDePage } from './PiedDePage'

type Props = ContextePage & {
  /** L'en-tête est posé sur la photo du haut de page. */
  surPhoto: boolean
  galerieVisible: boolean
  children: React.ReactNode
}

/* Le cadre de chaque page : lien d'évitement, en-tête, contenu, pied de
   page et barre mobile. Sur téléphone, une marge en bas laisse la place
   à la barre fixe. */
export function PageSite({ langue, page, metier, surPhoto, galerieVisible, children }: Props) {
  return (
    <>
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:bg-white focus:px-4 focus:py-3 focus:text-black"
      >
        {TEXTES[langue].lienEvitement}
      </a>
      <div className="relative">
        <EnTete langue={langue} page={page} metier={metier} surPhoto={surPhoto} galerieVisible={galerieVisible} />
        <main id="contenu">{children}</main>
      </div>
      <PiedDePage langue={langue} page={page} metier={metier} />
      <div aria-hidden="true" className="h-16 md:hidden" />
      <BarreMobile langue={langue} />
    </>
  )
}
