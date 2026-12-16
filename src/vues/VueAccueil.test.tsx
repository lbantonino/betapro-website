// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { p } from '@/lib/photos/essai'
import { VueAccueil } from './VueAccueil'

beforeEach(() => vi.stubEnv('CLOUDINARY_CLOUD_NAME', 'demo'))

describe('VueAccueil', () => {
  it("suit la maquette sans photos publiées", () => {
    render(<VueAccueil langue="fr" photos={[]} />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Bâtir.*Rénover.*Finir/)
    expect(screen.getAllByTestId('tuile-metier')).toHaveLength(7)
    expect(screen.queryByRole('heading', { name: 'Réalisations' })).toBeNull()
    expect(screen.getByTestId('tuile-toiture').querySelector('img')!.getAttribute('srcset')).toContain(
      'betapro/site/toiture-tuiles',
    )
    expect(screen.getByTestId('tuile-toiture')).toHaveAttribute('href', '/fr/services/toiture')
    expect(screen.getByRole('link', { name: 'Choisir un moment' })).toHaveAttribute('href', '#rappel')
    expect(document.getElementById('rappel')).not.toBeNull()
    expect(screen.getByRole('heading', { name: 'Être rappelé' })).toBeVisible()
  })

  it('propose les deux projets : construire et rénover', () => {
    render(<VueAccueil langue="fr" photos={[]} />)
    const construire = screen.getByRole('heading', { level: 3, name: 'Construction neuve' }).closest('article')!
    const renover = screen.getByRole('heading', { level: 3, name: 'Rénovation complète' }).closest('article')!
    expect(within(construire).getByRole('link', { name: /Voir le détail/ })).toHaveAttribute(
      'href',
      '/fr/services/construction-neuve',
    )
    expect(within(renover).getByRole('link', { name: /Voir le détail/ })).toHaveAttribute(
      'href',
      '/fr/services/renovation-complete',
    )
    expect(within(construire).getByRole('link', { name: 'Parler de mon projet' })).toHaveAttribute('href', '#rappel')
    expect(within(construire).getByRole('img').getAttribute('srcset')).toContain('betapro/site/maison-contemporaine')
  })

  it('montre les 4 étapes d’un chantier à côté du rappel', () => {
    render(<VueAccueil langue="fr" photos={[]} />)
    const rappel = document.getElementById('rappel')!
    const etapes = within(rappel).getByRole('list', { name: 'Comment se passe un chantier' })
    expect(within(etapes).getAllByRole('listitem').map((li) => li.querySelector('h3')!.textContent)).toEqual([
      'On vous rappelle',
      'Visite et devis',
      'Le chantier',
      'La réception',
    ])
    expect(within(rappel).getByRole('img').getAttribute('srcset')).toContain('betapro/site/plans')
  })

  it('montre les vraies photos et la mosaïque dès 4 photos', () => {
    const vraies = [p({ metier: 'toiture', publicId: 'betapro/realisations/vraie' }), p({}), p({}), p({})]
    render(<VueAccueil langue="nl" photos={vraies} />)
    expect(screen.getByRole('heading', { name: 'Realisaties' })).toBeVisible()
    expect(screen.getAllByRole('figure')).toHaveLength(4)
    expect(screen.getByTestId('tuile-toiture').querySelector('img')!.getAttribute('srcset')).toContain(
      'betapro/realisations/vraie',
    )
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Bouwen.*Renoveren.*Afwerken/)
  })

  it("décrit l'entreprise aux moteurs de recherche", () => {
    render(<VueAccueil langue="fr" photos={[]} />)
    const donnees = JSON.parse(document.querySelector('script[type="application/ld+json"]')!.textContent!)
    expect(donnees).toMatchObject({
      '@type': 'GeneralContractor',
      legalName: 'Betapro SRL',
      vatID: 'BE0734976621',
      address: { addressLocality: 'Dilbeek', postalCode: '1700', addressCountry: 'BE' },
    })
  })
})
