// @vitest-environment jsdom
import { COORDONNEES_PAR_DEFAUT } from '@/content/entreprise'
import { IMAGES } from '@/content/images'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { p } from '@/lib/photos/essai'
import { chemin } from '@/lib/routes'
import { VueAccueil } from './VueAccueil'

beforeEach(() => vi.stubEnv('CLOUDINARY_CLOUD_NAME', 'demo'))

describe('VueAccueil', () => {
  it('ne montre la mosaïque qu’avec des photos cochées pour la page Réalisations', () => {
    const quatre = [p({}), p({}), p({}), p({})]
    const { unmount } = render(<VueAccueil langue="fr" photos={quatre} images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT} />)
    expect(screen.getByRole('heading', { name: 'Réalisations' })).toBeVisible()
    unmount()
    render(<VueAccueil langue="fr" photos={[...quatre.slice(0, 3), p({ surRealisations: false })]} images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT} />)
    expect(screen.queryByRole('heading', { name: 'Réalisations' })).toBeNull()
  })

  it("suit la maquette sans photos publiées", () => {
    render(<VueAccueil langue="fr" photos={[]} images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT} />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Bâtir.*Rénover.*Finir/)
    const heros = screen.getByRole('heading', { level: 1 }).closest('section')!
    expect(within(heros).getAllByRole('img')[0].getAttribute('srcset')).toContain('betapro/site/maison-contemporaine')
    expect(screen.getAllByTestId('tuile-metier')).toHaveLength(7)
    expect(screen.queryByRole('heading', { name: 'Réalisations' })).toBeNull()
    expect(screen.getByTestId('tuile-toiture').querySelector('img')!.getAttribute('srcset')).toContain(
      'betapro/site/toiture-tuiles',
    )
    expect(screen.getByTestId('tuile-toiture')).toHaveAttribute('href', '/fr/services/toiture')
    expect(within(heros).getByRole('link', { name: 'Être rappelé' })).toHaveAttribute('href', '#rappel')
    expect(document.getElementById('rappel')).not.toBeNull()
    expect(screen.getByRole('heading', { name: 'Être rappelé' })).toBeVisible()
  })

  it('centre le haut de l’accueil, sans la carte « Un projet ? », avec un petit bouton sur ordinateur', () => {
    render(<VueAccueil langue="fr" photos={[]} images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT} />)
    const titre = screen.getByRole('heading', { level: 1 })
    const heros = titre.closest('section')!
    expect(titre.parentElement).toHaveClass('items-center', 'text-center')
    // La photo passe sous la barre flottante : le texte lui laisse la place.
    expect(titre.closest('.marges')!.className).toMatch(/pt-\[calc\(var\(--sous-barre\)/)
    expect(within(heros).queryByText('Un projet ?')).toBeNull()
    const bouton = within(heros).getByRole('link', { name: 'Être rappelé' })
    expect(bouton).toHaveAttribute('href', '#rappel')
    expect(bouton.parentElement).toHaveClass('hidden', 'md:flex')
    expect(within(heros).getByText(/ou appelez le/)).toBeVisible()
    expect(within(heros).getByRole('link', { name: '+32 477 49 24 22' })).toHaveAttribute('href', 'tel:+32477492422')
  })

  it('sans numéro de téléphone, garde le bouton sans « ou appelez le »', () => {
    render(
      <VueAccueil
        langue="nl"
        photos={[]}
        images={IMAGES}
        coordonnees={{ ...COORDONNEES_PAR_DEFAUT, telephoneE164: null }}
      />,
    )
    const heros = screen.getByRole('heading', { level: 1 }).closest('section')!
    expect(within(heros).getByRole('link', { name: 'Teruggebeld worden' })).toHaveAttribute('href', '#rappel')
    expect(within(heros).queryByText(/of bel/)).toBeNull()
  })

  it('centre sur téléphone les titres hors des cartes, pas sur ordinateur', () => {
    const quatre = [p({}), p({}), p({}), p({})]
    render(<VueAccueil langue="fr" photos={quatre} images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT} />)
    for (const nom of ['Tous les corps de métier', 'Réalisations', 'Questions fréquentes'])
      expect(screen.getByRole('heading', { level: 2, name: nom })).toHaveClass('text-center', 'md:text-left')
    const intro = screen.getByText(/Un seul devis, une seule équipe/)
    expect(intro).toHaveClass('text-center', 'md:text-left')
    // Les réponses de la FAQ restent alignées à gauche.
    expect(screen.getByText(/vous pouvez faire appel à BetaPro pour un seul métier/)).not.toHaveClass('text-center')
  })

  it('propose de construire, de tout rénover ou un seul service', () => {
    render(<VueAccueil langue="fr" photos={[]} images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT} />)
    const carte = (nom: string) => screen.getByRole('heading', { level: 3, name: nom }).closest('article')!
    const construire = carte('Construire')
    const renover = carte('Tout rénover')
    const unService = carte('Un seul service')
    expect(within(construire).getByRole('link', { name: /construction neuve/i })).toHaveAttribute(
      'href',
      '/fr/services/construction-neuve',
    )
    expect(within(renover).getByRole('link', { name: /rénovation complète/i })).toHaveAttribute(
      'href',
      '/fr/services/renovation-complete',
    )
    for (const c of [construire, renover, unService]) {
      expect(within(c).getByRole('link', { name: 'Parler de mon projet' })).toHaveAttribute('href', '#rappel')
    }
    expect(within(unService).getByRole('link', { name: 'Voir tous les services' })).toHaveAttribute(
      'href',
      chemin('services', 'fr'),
    )
    expect(within(construire).getByRole('img').getAttribute('srcset')).toContain('betapro/site/maconnerie-blocs')
    // Le fond de la carte « Un seul service » : les photos des 6 métiers qu'on peut demander seuls, en carrés.
    const carres = unService.querySelectorAll('img')
    expect(carres).toHaveLength(6)
    expect(carres[2].getAttribute('srcset')).toContain('betapro/site/sdb-carrelage-gris')
  })

  it('montre les 4 étapes d’un chantier en haut de la section rappel', () => {
    render(<VueAccueil langue="fr" photos={[]} images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT} />)
    const rappel = document.getElementById('rappel')!
    const etapes = within(rappel).getByRole('list', { name: 'Comment se passe un chantier' })
    expect(within(etapes).getAllByRole('listitem').map((li) => li.querySelector('h3')!.textContent)).toEqual([
      'On vous rappelle',
      'Visite et devis',
      'Le chantier',
      'La réception',
    ])
    const formulaire = within(rappel).getByRole('button', { name: 'Demander un rappel' })
    expect(etapes.compareDocumentPosition(formulaire) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(within(rappel).getByRole('img').getAttribute('srcset')).toContain('betapro/site/plans')
  })

  it('montre les vraies photos et la mosaïque dès 4 photos', () => {
    const vraies = [p({ metier: 'toiture', publicId: 'betapro/realisations/vraie' }), p({}), p({}), p({})]
    render(<VueAccueil langue="nl" photos={vraies} images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT} />)
    expect(screen.getByRole('heading', { name: 'Realisaties' })).toBeVisible()
    expect(screen.getAllByRole('figure')).toHaveLength(4)
    const mosaique = screen.getByRole('heading', { name: 'Realisaties' }).closest('section')!
    expect(within(mosaique).getByRole('link', { name: /Alle realisaties bekijken/ })).toHaveAttribute(
      'href',
      chemin('realisations', 'nl'),
    )
    // La tuile garde la photo choisie pour le métier, jamais une réalisation.
    expect(screen.getByTestId('tuile-toiture').querySelector('img')!.getAttribute('srcset')).toContain(
      'betapro/site/toiture-tuiles',
    )
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Bouwen.*Renoveren.*Afwerken/)
  })

  it("ouvre une réalisation de l'accueil dans la visionneuse, et passe aux suivantes", async () => {
    const user = userEvent.setup()
    const titres = ['Salle de bain en marbre', 'Cuisine ouverte', 'Salon', "Salle d'eau", 'Toiture']
    render(<VueAccueil langue="fr" photos={titres.map((t) => p({ titre: { fr: t, nl: t } }))} images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT} />)
    await user.click(screen.getByRole('button', { name: 'Agrandir Cuisine ouverte' }))
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByRole('heading', { name: 'Cuisine ouverte' })).toBeVisible()
    expect(dialog).toHaveTextContent('2 / 4')
    await user.click(within(dialog).getByRole('button', { name: 'Photo suivante' }))
    expect(within(dialog).getByRole('heading', { name: 'Salon' })).toBeVisible()
    await user.click(within(dialog).getByRole('button', { name: 'Photo suivante' }))
    await user.click(within(dialog).getByRole('button', { name: 'Photo suivante' }))
    // Seules les 4 photos de l'accueil défilent : après la quatrième, on revient à la première.
    expect(within(dialog).getByRole('heading', { name: 'Salle de bain en marbre' })).toBeVisible()
  })

  it('rassemble les questions fréquentes sur l’accueil', () => {
    render(<VueAccueil langue="fr" photos={[]} images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT} />)
    const section = screen.getByRole('heading', { name: 'Questions fréquentes' }).closest('section')!
    expect(section.querySelectorAll('details')).toHaveLength(5)
  })

  it("décrit l'entreprise aux moteurs de recherche", () => {
    render(<VueAccueil langue="fr" photos={[]} images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT} />)
    const donnees = JSON.parse(document.querySelector('script[type="application/ld+json"]')!.textContent!)
    expect(donnees).toMatchObject({
      '@type': 'GeneralContractor',
      legalName: 'Betapro SRL',
      vatID: 'BE0734976621',
      address: { addressLocality: 'Dilbeek', postalCode: '1700', addressCountry: 'BE' },
    })
  })
})
