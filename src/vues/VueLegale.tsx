import { BandeauPage } from '@/components/BandeauPage'
import type { Coordonnees } from '@/content/entreprise'
import { A_RELIRE, textesLegaux, type PageLegale } from '@/content/legal'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import type { ImagesSite } from '@/lib/photosSite/choix'

/* Mentions légales et confidentialité : un titre, l'avertissement de
   relecture, puis les sections, en une colonne au milieu de la page, le
   texte aligné à gauche. */
export function VueLegale({
  langue,
  page,
  images,
  coordonnees,
}: {
  langue: Langue
  page: PageLegale
  images: ImagesSite
  coordonnees: Coordonnees
}) {
  const t = TEXTES[langue].piedDePage
  return (
    <>
      <BandeauPage langue={langue} titre={page === 'mentions' ? t.mentions : t.confidentialite} images={images} />
      <div className="marges pb-20 md:pb-28">
        <div className="conteneur">
          <div className="mx-auto max-w-[760px]">
            <p className="m-0 mb-12 border-l-[3px] border-rouge pl-4 text-[15px] text-texte-2">{A_RELIRE[langue]}</p>
            {textesLegaux(page, langue, coordonnees).map((section) => (
              <section key={section.titre} className="mb-12 last:mb-0">
                <h2 className="titre m-0 mb-4 text-[26px] leading-tight">{section.titre}</h2>
                {section.paragraphes.map((paragraphe) => (
                  <p key={paragraphe} className="m-0 mb-3 text-[17px] leading-[1.65] last:mb-0">
                    {paragraphe}
                  </p>
                ))}
              </section>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}
