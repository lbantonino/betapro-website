import type { Metadata } from 'next'
import { IMAGES, type ImageFixe } from '@/content/images'
import { metierParId, type MetierId } from '@/content/metiers'
import { TEXTES } from '@/content/textes'
import { LANGUES, LOCALE, type Langue } from './i18n'
import { urlImagePartage } from './photos/url'
import { alternatives, chemin, type PageCle } from './routes'
import { urlSite } from './site'

export { urlSite }

const ACCUEIL: Record<Langue, { titre: string; description: string }> = {
  fr: {
    titre: 'BetaPro · Construction et rénovation partout en Belgique',
    description:
      'Entreprise générale du bâtiment à Dilbeek : gros œuvre, toiture, carrelage, plomberie, électricité et finitions. Une seule équipe, partout en Belgique.',
  },
  nl: {
    titre: 'BetaPro · Bouw en renovatie in heel België',
    description:
      'Algemene bouwonderneming in Dilbeek: ruwbouw, dakwerken, tegelwerk, sanitair, elektriciteit en afwerking. Eén ploeg, overal in België.',
  },
}

const LEGALES: Record<Langue, { mentions: string; confidentialite: string }> = {
  fr: {
    mentions: "Mentions légales du site de Betapro SRL : éditeur, numéro d'entreprise, hébergeur.",
    confidentialite: 'Comment Betapro SRL traite les données envoyées par les formulaires du site, et vos droits.',
  },
  nl: {
    mentions: 'Wettelijke vermeldingen van de website van Betapro SRL: uitgever, ondernemingsnummer, hosting.',
    confidentialite: 'Hoe Betapro SRL de gegevens uit de formulieren van de website verwerkt, en uw rechten.',
  },
}

/* Ce que dit l'image de partage, pour son texte alternatif. */
const PARTAGE: Record<Langue, string> = {
  fr: 'BetaPro, votre entrepreneur en construction et rénovation, partout en Belgique',
  nl: 'BetaPro, uw aannemer voor bouw en renovatie, in heel België',
}

function titreEtDescription(page: PageCle, langue: Langue, metier?: MetierId): { titre: string; description: string } {
  const t = TEXTES[langue]
  switch (page) {
    case 'accueil':
      return ACCUEIL[langue]
    case 'services':
      return { titre: t.services.titre, description: t.services.intro }
    case 'metier': {
      const m = metierParId(metier!)
      return { titre: m.nom[langue], description: m.intro[langue] }
    }
    case 'realisations':
      return { titre: t.menu.realisations, description: t.galerie.intro }
    case 'contact':
      return { titre: t.menu.contact, description: t.contact.intro }
    case 'mentions':
      return { titre: t.piedDePage.mentions, description: LEGALES[langue].mentions }
    case 'confidentialite':
      return { titre: t.piedDePage.confidentialite, description: LEGALES[langue].confidentialite }
  }
}

/** Les adresses complètes d'une page dans chaque langue, pour hreflang. */
export function adressesParLangue(page: PageCle, metier?: MetierId): Record<'fr-BE' | 'nl-BE', string> {
  const chemins = alternatives(page, metier)
  return Object.fromEntries(LANGUES.map((l) => [LOCALE[l], `${urlSite()}${chemins[l]}`])) as Record<
    'fr-BE' | 'nl-BE',
    string
  >
}

/* Le titre « <Page> · BetaPro », la description, l'adresse canonique, les
   deux langues et l'aperçu de partage (le logo et une phrase sur la photo du héros) d'une page. */
export function metadonnees(
  page: PageCle,
  langue: Langue,
  metier?: MetierId,
  heros: ImageFixe = IMAGES.heros,
): Metadata {
  const { titre, description } = titreEtDescription(page, langue, metier)
  const titreComplet = page === 'accueil' ? titre : `${titre} · BetaPro`
  const canonique = `${urlSite()}${chemin(page, langue, metier)}`
  return {
    title: page === 'accueil' ? { absolute: titre } : titreComplet,
    description,
    alternates: { canonical: canonique, languages: adressesParLangue(page, metier) },
    openGraph: {
      type: 'website',
      siteName: 'BetaPro',
      locale: LOCALE[langue].replace('-', '_'),
      url: canonique,
      title: titreComplet,
      description,
      images: [
        {
          url: urlImagePartage(heros.publicId, langue),
          width: 1200,
          height: 630,
          alt: `${PARTAGE[langue]}. ${heros.alt[langue]}`,
        },
      ],
    },
  }
}
