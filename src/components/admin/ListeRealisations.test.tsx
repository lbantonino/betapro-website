// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { MetierId } from '@/content/metiers'
import type { Photo } from '@/lib/photos/types'
import { ListeRealisations, type ActionsListe } from './ListeRealisations'

const push = vi.fn()
const refresh = vi.fn()
vi.mock('next/navigation', async (orig) => ({
  ...(await orig<typeof import('next/navigation')>()),
  useRouter: () => ({ push, refresh }),
}))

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
    surRealisations: true,
    surService: true,
    ...sur,
  }
}

const MAINTENANT = new Date('2026-12-18T10:00:00.000Z')

function rendre(
  photos: Photo[],
  filtre: MetierId | null = null,
  sur: Partial<ActionsListe> = {},
  { demoVisibles = true, maintenant = MAINTENANT, gardees = [] }: { demoVisibles?: boolean; maintenant?: Date; gardees?: string[] } = {},
) {
  const actions = {
    deplacer: vi.fn<ActionsListe['deplacer']>(async () => ({ etat: 'ok' })),
    restaurer: vi.fn<ActionsListe['restaurer']>(async () => ({ etat: 'ok' })),
    ...sur,
  }
  render(<ListeRealisations photos={photos} filtre={filtre} actions={actions} demoVisibles={demoVisibles} maintenant={maintenant} gardees={gardees} />)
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

  it('déplace une photo avec le bon sens', async () => {
    const user = userEvent.setup()
    const actions = rendre(trois)
    await user.click(screen.getByRole('button', { name: 'Descendre « Cuisine ouverte »' }))
    expect(actions.deplacer).toHaveBeenCalledWith('a', 1, { liste: 'galerie', metier: null })
    await user.click(screen.getByRole('button', { name: 'Monter « Toit neuf »' }))
    expect(actions.deplacer).toHaveBeenCalledWith('b', -1, { liste: 'galerie', metier: null })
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
    expect(actions.restaurer).toHaveBeenCalledWith('d')
  })

  it('après 30 jours à la corbeille, plus de « Restaurer » : la photo ne peut plus être restaurée', () => {
    const recente = photo('d', 'Salle de bain grise', { corbeilleLe: '2026-11-19T10:00:00.000Z' })
    const ancienne = photo('e', 'Façade', { corbeilleLe: '2026-11-18T10:00:00.000Z' })
    rendre([...trois, recente, ancienne])
    expect(screen.getAllByRole('button', { name: 'Restaurer' })).toHaveLength(1)
    const ligne = screen.getByText('Façade').closest('div')!
    expect(within(ligne).queryByRole('button', { name: 'Restaurer' })).toBeNull()
    expect(within(ligne).getByText('Ne peut plus être restaurée.')).toBeTruthy()
    expect(within(screen.getByText('Salle de bain grise').closest('div')!).getByRole('button', { name: 'Restaurer' })).toBeTruthy()
  })

  it('photos de démo masquées du site (PHOTOS_DEMO=masquees) : ni comptées « sur le site », ni « Publiée »', () => {
    const demoPubliee = photo('d', 'Toiture en ardoise', { ordre: 4, demo: true })
    rendre([...trois, demoPubliee], null, {}, { demoVisibles: false })
    expect(screen.getByText('4 photos, 2 sur le site')).toBeTruthy()
    const ligne = screen.getAllByRole('listitem')[3]
    expect(within(ligne).getByText('Masquée')).toBeTruthy()
    expect(within(ligne).queryByText('Publiée')).toBeNull()
    expect(within(ligne).getByText('Démo')).toBeTruthy()
  })

  it('photos de démo affichées : une démo publiée est « Publiée » et comptée', () => {
    const demoPubliee = photo('d', 'Toiture en ardoise', { ordre: 4, demo: true })
    rendre([...trois, demoPubliee])
    expect(screen.getByText('4 photos, 3 sur le site')).toBeTruthy()
    expect(within(screen.getAllByRole('listitem')[3]).getByText('Publiée')).toBeTruthy()
  })

  it('passé 30 jours, une photo qui sert encore de fond est « Gardée », sans « Restaurer » ni « Ne peut plus »', () => {
    const gardee = photo('f', 'Façade ouest', { corbeilleLe: '2026-11-01T10:00:00.000Z' })
    const autre = photo('g', 'Toit plat', { corbeilleLe: '2026-11-01T10:00:00.000Z' })
    rendre([gardee, autre], null, {}, { gardees: ['betapro/realisations/f'] })
    const ligne = screen.getByText('Façade ouest').closest('div')!
    expect(within(ligne).getByText("Gardée tant qu'elle sert de fond")).toBeVisible()
    expect(within(ligne).queryByRole('button', { name: 'Restaurer' })).toBeNull()
    expect(within(ligne).queryByText('Ne peut plus être restaurée.')).toBeNull()
    expect(within(ligne).queryByText(/Effacée pour de bon/)).toBeNull()
    expect(within(screen.getByText('Toit plat').closest('div')!).queryByText("Gardée tant qu'elle sert de fond")).toBeNull()
  })

  it('une photo récente à la corbeille qui sert de fond est « Gardée » (pas de date d’effacement) et garde « Restaurer »', () => {
    const recente = photo('d', 'Salle de bain grise', { corbeilleLe: '2026-12-10T10:00:00.000Z' })
    rendre([recente], null, {}, { gardees: ['betapro/realisations/d'] })
    expect(screen.getByRole('button', { name: 'Restaurer' })).toBeVisible()
    expect(screen.getByText("Gardée tant qu'elle sert de fond")).toBeVisible()
    expect(screen.queryByText(/Effacée pour de bon/)).toBeNull()
  })

  it('sans photo à la corbeille, la section est absente', () => {
    rendre(trois)
    expect(screen.queryByText(/Corbeille/)).toBeNull()
  })

  it('une session expirée est dite, avec le lien de reconnexion', async () => {
    const user = userEvent.setup()
    rendre(trois, null, { deplacer: vi.fn(async () => ({ etat: 'session_expiree' as const })) })
    await user.click(screen.getByRole('button', { name: 'Descendre « Cuisine ouverte »' }))
    expect((await screen.findByRole('alert')).textContent).toContain('Votre session a expiré.')
    expect(screen.getByRole('link', { name: 'Reconnectez-vous.' }).getAttribute('href')).toBe('/admin/connexion')
    expect(refresh).not.toHaveBeenCalled()
  })

  it('une erreur technique ou une exception affiche le message de nouvel essai', async () => {
    const user = userEvent.setup()
    rendre(trois, null, { deplacer: vi.fn(async () => ({ etat: 'erreur_technique' as const })) })
    await user.click(screen.getByRole('button', { name: 'Descendre « Cuisine ouverte »' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Un problème est survenu. Réessayez dans un instant.')
  })

  it('un échec de « Restaurer » est dit aussi', async () => {
    const user = userEvent.setup()
    const supprimee = photo('d', 'Salle de bain grise', { corbeilleLe: '2026-12-10T10:00:00.000Z' })
    rendre([...trois, supprimee], null, { restaurer: vi.fn(async () => ({ etat: 'refuse' as const, raison: 'introuvable' as const })) })
    await user.click(screen.getByRole('button', { name: 'Restaurer' }))
    expect((await screen.findByRole('alert')).textContent).toBe("Cette photo n'existe plus.")
  })

  it('pendant un appel, flèches et « Restaurer » sont bloquées : un double toucher ne déplace qu’une fois', async () => {
    const user = userEvent.setup()
    let fin!: () => void
    const deplacer = vi.fn<ActionsListe['deplacer']>(() => new Promise((r) => (fin = () => r({ etat: 'ok' }))))
    rendre(trois, null, { deplacer })
    const fleche = screen.getByRole('button', { name: 'Descendre « Cuisine ouverte »' })
    await user.dblClick(fleche)
    expect(deplacer).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Monter « Toit neuf »' })).toHaveProperty('disabled', true)
    fin()
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
    expect(screen.getByRole('button', { name: 'Monter « Toit neuf »' })).toHaveProperty('disabled', false)
  })

  it('dit sous chaque photo où elle est montrée', () => {
    rendre([
      photo('a', 'Alpha', { ordre: 1 }),
      photo('b', 'Bravo', { ordre: 2, surService: false }),
      photo('c', 'Charlie', { ordre: 3, surRealisations: false }),
    ])
    const ligne = (t: string) => screen.getByText(t).closest('li') as HTMLElement
    expect(within(ligne('Alpha')).getByText('Réalisations · Service')).toBeTruthy()
    expect(within(ligne('Bravo')).getByText('Réalisations')).toBeTruthy()
    expect(within(ligne('Charlie')).getByText('Service')).toBeTruthy()
  })
})
