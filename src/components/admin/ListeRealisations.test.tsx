// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { MetierId } from '@/content/metiers'
import type { Photo } from '@/lib/photos/types'
import { ListeRealisations } from './ListeRealisations'

const push = vi.fn()
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }))

function photo(nom: string, titre: string, sur: Partial<Photo> = {}): Photo {
  return {
    publicId: `betapro/realisations/${nom}`,
    largeur: 2000,
    hauteur: 1500,
    titre: { fr: titre, nl: titre },
    legende: { fr: '', nl: '' },
    metier: 'toiture',
    publiee: true,
    ordre: 1,
    demo: false,
    creeeLe: '2026-12-01T10:00:00.000Z',
    corbeilleLe: null,
    nlAVerifier: false,
    ...sur,
  }
}

function rendre(photos: Photo[], filtre: MetierId | null = null) {
  const actions = {
    deplacer: vi.fn(async () => ({ etat: 'ok' as const })),
    restaurer: vi.fn(async () => ({ etat: 'ok' as const })),
  }
  render(<ListeRealisations photos={photos} filtre={filtre} actions={actions} />)
  return actions
}

describe('ListeRealisations', () => {
  const trois = [
    photo('a', 'Cuisine ouverte', { ordre: 1, metier: 'renovation-complete' }),
    photo('b', 'Toit neuf', { ordre: 2, publiee: false, demo: true }),
    photo('c', 'Carrelage salle de bain', { ordre: 3, metier: 'carrelage' }),
  ]

  it('montre titre, métier, état et « Démo »', () => {
    rendre(trois)
    expect(screen.getByText('3 photos, 2 sur le site')).toBeTruthy()
    const lignes = screen.getAllByRole('listitem')
    expect(within(lignes[0]).getByText('Cuisine ouverte')).toBeTruthy()
    expect(within(lignes[0]).getByText('Rénovation complète')).toBeTruthy()
    expect(within(lignes[0]).getByText('Publiée')).toBeTruthy()
    expect(within(lignes[0]).queryByText('Démo')).toBeNull()
    expect(within(lignes[1]).getByText('Masquée')).toBeTruthy()
    expect(within(lignes[1]).getByText('Démo')).toBeTruthy()
  })

  it('désactive ↑ sur la première et ↓ sur la dernière, avec des noms accessibles', () => {
    rendre(trois)
    expect(screen.getByRole('button', { name: 'Monter « Cuisine ouverte »' })).toHaveProperty('disabled', true)
    expect(screen.getByRole('button', { name: 'Descendre « Cuisine ouverte »' })).toHaveProperty('disabled', false)
    expect(screen.getByRole('button', { name: 'Monter « Toit neuf »' })).toHaveProperty('disabled', false)
    expect(screen.getByRole('button', { name: 'Descendre « Carrelage salle de bain »' })).toHaveProperty('disabled', true)
  })

  it('avec un filtre, seules les photos du métier restent et les flèches suivent cette liste', () => {
    rendre(trois, 'toiture')
    expect(screen.queryByText('Cuisine ouverte')).toBeNull()
    expect(screen.getByRole('button', { name: 'Monter « Toit neuf »' })).toHaveProperty('disabled', true)
    expect(screen.getByRole('button', { name: 'Descendre « Toit neuf »' })).toHaveProperty('disabled', true)
  })

  // React ajoute le FormData du formulaire en dernier argument de l'action liée.
  it('déplace une photo avec le bon sens', async () => {
    const user = userEvent.setup()
    const actions = rendre(trois)
    await user.click(screen.getByRole('button', { name: 'Descendre « Cuisine ouverte »' }))
    expect(actions.deplacer).toHaveBeenCalledWith('a', 1, null, expect.any(FormData))
    await user.click(screen.getByRole('button', { name: 'Monter « Toit neuf »' }))
    expect(actions.deplacer).toHaveBeenCalledWith('b', -1, null, expect.any(FormData))
  })

  it('un filtre sans photo dit « Aucune réalisation pour ce métier. »', () => {
    rendre(trois, 'electricite')
    expect(screen.getByText('Aucune réalisation pour ce métier.')).toBeTruthy()
  })

  it('range la corbeille à part, avec la date de suppression définitive', async () => {
    const user = userEvent.setup()
    const supprimee = photo('d', 'Salle de bain grise', { corbeilleLe: '2026-12-10T10:00:00.000Z' })
    const actions = rendre([...trois, supprimee])
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getByText('Corbeille (1)')).toBeTruthy()
    expect(screen.getByText('Salle de bain grise')).toBeTruthy()
    expect(screen.getByText('Effacée pour de bon après le 9 janvier 2027')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Restaurer' }))
    expect(actions.restaurer).toHaveBeenCalledWith('d', expect.any(FormData))
  })

  it('sans photo à la corbeille, la section est absente', () => {
    rendre(trois)
    expect(screen.queryByText(/Corbeille/)).toBeNull()
  })
})
