import { BandeauPage } from '@/components/BandeauPage'
import { Galerie } from '@/components/Galerie'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import { pourGalerie } from '@/lib/photos/selection'
import type { Photo } from '@/lib/photos/types'
import type { ImagesSite } from '@/lib/photosSite/choix'

/* Les réalisations : un titre sur la photo du haut, puis la galerie filtrable. */
export function VueRealisations({ langue, photos, images }: { langue: Langue; photos: Photo[]; images: ImagesSite }) {
  const t = TEXTES[langue]
  return (
    <>
      <BandeauPage langue={langue} titre={t.menu.realisations} intro={t.galerie.intro} images={images} image="realisations" />
      <div className="marges pt-12 pb-20 md:pt-20 md:pb-28">
        <div className="conteneur">
          <Galerie langue={langue} photos={pourGalerie(photos)} />
        </div>
      </div>
    </>
  )
}
