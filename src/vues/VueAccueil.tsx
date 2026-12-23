import { Heros } from '@/components/accueil/Heros'
import { MosaiqueRealisations } from '@/components/accueil/MosaiqueRealisations'
import { Projets } from '@/components/accueil/Projets'
import { QuestionsFrequentes } from '@/components/accueil/QuestionsFrequentes'
import { SectionRappel } from '@/components/accueil/SectionRappel'
import { TuilesMetiers } from '@/components/accueil/TuilesMetiers'
import { connue, ENTREPRISE, type Coordonnees } from '@/content/entreprise'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import type { ImagesSite } from '@/lib/photosSite/choix'
import { galerieVisible, pourGalerie } from '@/lib/photos/selection'
import type { Photo } from '@/lib/photos/types'
import { chemin } from '@/lib/routes'
import { urlSite } from '@/lib/site'

/* La fiche de l'entreprise pour les moteurs de recherche. Le téléphone
   et l'e-mail n'y entrent qu'une fois connus. */
function donneesStructurees(langue: Langue, c: Coordonnees) {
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
      ...(connue(c.adresse) ? { streetAddress: c.adresse } : {}),
      addressLocality: c.commune,
      postalCode: c.codePostal,
      addressCountry: 'BE',
    },
    areaServed: { '@type': 'Country', name: langue === 'fr' ? 'Belgique' : 'België' },
    ...(c.telephoneE164 ? { telephone: c.telephoneE164 } : {}),
    ...(connue(c.email) ? { email: c.email } : {}),
  }
}

export function VueAccueil({
  langue,
  photos,
  images,
  coordonnees,
}: {
  langue: Langue
  photos: Photo[]
  images: ImagesSite
  coordonnees: Coordonnees
}) {
  const t = TEXTES[langue]
  const json = JSON.stringify(donneesStructurees(langue, coordonnees)).replace(/</g, '\\u003c')
  return (
    <>
      <Heros langue={langue} images={images} coordonnees={coordonnees} />
      <section aria-labelledby="titre-metiers" className="marges py-20 md:py-28">
        <div className="conteneur">
          <div className="mb-10 flex flex-col items-center gap-6 md:mb-12 md:flex-row md:flex-wrap md:items-end md:justify-between">
            <h2 id="titre-metiers" className="titre-section m-0 text-center md:text-left">
              {t.accueil.metiersTitre}
            </h2>
            <p className="m-0 max-w-[420px] text-center text-[17px] leading-[1.6] text-texte-2 md:text-left">
              {t.accueil.metiersIntro}
            </p>
          </div>
          <TuilesMetiers langue={langue} images={images} />
          <Projets langue={langue} images={images} />
        </div>
      </section>
      {galerieVisible(photos) && (
        <MosaiqueRealisations langue={langue} photos={pourGalerie(photos)} fondParDefaut={images.renovationComplete.publicId} />
      )}
      <QuestionsFrequentes langue={langue} />
      <SectionRappel langue={langue} images={images} coordonnees={coordonnees} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
    </>
  )
}
