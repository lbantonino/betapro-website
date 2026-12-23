// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { METIERS } from '@/content/metiers'
import { BarreAdmin } from './BarreAdmin'

const adresse = { chemin: '/admin', recherche: '' }
vi.mock('next/navigation', () => ({
  usePathname: () => adresse.chemin,
  useSearchParams: () => new URLSearchParams(adresse.recherche),
}))

function rendre(chemin = '/admin', recherche = '') {
  adresse.chemin = chemin
  adresse.recherche = recherche
  const deconnecter = vi.fn(async () => {})
  render(<BarreAdmin prenom="Salvatore" email="client@essai.test" deconnecter={deconnecter} />)
  return { deconnecter, nav: within(screen.getByRole('navigation', { name: "Navigation de l'admin" })) }
}

const courants = () => screen.getAllByRole('link').filter((a) => a.hasAttribute('aria-current'))

beforeEach(() => vi.clearAllMocks())

describe('BarreAdmin', () => {
  it('mène à tous les écrans de l’admin, dans l’ordre du site', () => {
    const { nav } = rendre()
    expect(nav.getAllByRole('link').map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
      ['Vue d’ensemble', '/admin'],
      ['Accueil', '/admin/site/accueil'],
      ['Services', '/admin/site/services'],
      ['Réalisations', '/admin/site/realisations'],
      ['Contact', '/admin/site/contact'],
      ['Mes coordonnées', '/admin/coordonnees'],
      ['Corbeille', '/admin/corbeille'],
    ])
    expect(screen.getByRole('link', { name: 'Ajouter des réalisations' })).toHaveAttribute('href', '/admin/ajouter')
  })

  it('ouvre le site public dans un autre onglet, sans perdre l’admin', () => {
    rendre()
    const lien = screen.getByRole('link', { name: /Voir le site/ })
    expect(lien).toHaveAttribute('href', '/fr')
    expect(lien).toHaveAttribute('target', '_blank')
  })

  it('marque l’écran ouvert, et lui seul', () => {
    rendre('/admin/site/realisations')
    expect(courants().map((a) => [a.textContent, a.getAttribute('aria-current')])).toEqual([['Réalisations', 'page']])
  })

  it('dans les services, déplie les 8 services et marque « Services » et celui qui est ouvert', () => {
    const { nav } = rendre('/admin/site/services/toiture')
    const services = nav.getAllByRole('link').filter((a) => a.getAttribute('href')?.startsWith('/admin/site/services/'))
    expect(services.map((a) => a.textContent)).toEqual(METIERS.map((m) => m.nom.fr))
    expect(courants().map((a) => [a.textContent, a.getAttribute('aria-current')])).toEqual([
      ['Services', 'true'],
      ['Toiture', 'page'],
    ])
  })

  it('sur la fiche d’une photo, marque la page d’où l’on vient, sans dire que c’est l’écran ouvert', () => {
    rendre('/admin/photos/toiture', 'retour=services/toiture')
    expect(courants().map((a) => [a.textContent, a.getAttribute('aria-current')])).toEqual([
      ['Services', 'true'],
      ['Toiture', 'true'],
    ])
  })

  it('sur « Ajouter », le bouton rouge est l’écran ouvert', () => {
    rendre('/admin/ajouter', 'vers=galerie')
    expect(courants().map((a) => a.textContent)).toEqual(['Ajouter des réalisations'])
  })

  it('dit qui est connecté, et déconnecte', async () => {
    const user = userEvent.setup()
    const { deconnecter } = rendre()
    expect(screen.getByText('Salvatore')).toBeVisible()
    expect(screen.getByText('client@essai.test')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Se déconnecter' }))
    expect(deconnecter).toHaveBeenCalledTimes(1)
  })
})
