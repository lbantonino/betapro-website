import { Heros } from '@/components/accueil/Heros'
import { MosaiqueRealisations } from '@/components/accueil/MosaiqueRealisations'
import { Projets } from '@/components/accueil/Projets'
import { QuestionsFrequentes } from '@/components/accueil/QuestionsFrequentes'
import { SectionRappel } from '@/components/accueil/SectionRappel'
import { TuilesMetiers } from '@/components/accueil/TuilesMetiers'
import { connue, ENTREPRISE } from '@/content/entreprise'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import type { ImagesSite } from '@/lib/photosSite/choix'
import { galerieVisible, pourGalerie } from '@/lib/photos/selection'
import type { Photo } from '@/lib/photos/types'
import { chemin } from '@/lib/routes'
import { urlSite } from '@/lib/site'

/* La fiche de l'entreprise pour les moteurs de recherche. Le téléphone
   et l'e-mail n'y entrent qu'une fois connus. */
function donneesStructurees(langue: Langue) {
  return {
    '@context': 'https://schema.org',
    '@type': 'GeneralContractor',
    name: ENTREPRISE.marque,
    legalName: ENTREPRISE.nom,
    vatID: ENTREPRISE.bce.replace(/\./g, ''),
    url: `${urlSite()}${chemin('accueil', langue)}`,
    logo: `${urlSite()}/logo/logo-complet.webp`,
    address: {
      '@type': 'PostalAddress',
      ...(connue(ENTREPRISE.adresse) ? { streetAddress: ENTREPRISE.adresse } : {}),
      addressLocality: ENTREPRISE.commune,
      postalCode: ENTREPRISE.codePostal,
      addressCountry: 'BE',
    },
    areaServed: { '@type': 'Country', name: langue === 'fr' ? 'Belgique' : 'België' },
    ...(ENTREPRISE.telephoneE164 ? { telephone: ENTREPRISE.telephoneE164 } : {}),
    ...(connue(ENTREPRISE.email) ? { email: ENTREPRISE.email } : {}),
  }
}

export function VueAccueil({ langue, photos, images }: { langue: Langue; photos: Photo[]; images: ImagesSite }) {
  const t = TEXTES[langue]
  const json = JSON.stringify(donneesStructurees(langue)).replace(/</g, '\\u003c')
  return (
    <>
      <Heros langue={langue} images={images} />
      <section aria-labelledby="titre-metiers" className="marges py-20 md:py-28">
        <div className="conteneur">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-6 md:mb-12">
            <h2 id="titre-metiers" className="titre-section m-0">
              {t.accueil.metiersTitre}
            </h2>
            <p className="m-0 max-w-[420px] text-[17px] leading-[1.6] text-texte-2">{t.accueil.metiersIntro}</p>
          </div>
          <TuilesMetiers langue={langue} images={images} />
          <Projets langue={langue} images={images} />
        </div>
      </section>
      {galerieVisible(photos) && (
        <MosaiqueRealisations langue={langue} photos={pourGalerie(photos)} fondParDefaut={images.renovationComplete.publicId} />
      )}
      <QuestionsFrequentes langue={langue} />
      <SectionRappel langue={langue} images={images} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
    </>
  )
}
