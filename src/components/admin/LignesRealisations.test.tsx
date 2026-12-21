// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { EcranAdmin } from '@/lib/admin/ecrans'
import { p } from '@/lib/photos/essai'
import type { ListeOrdre } from '@/lib/photos/selection'
import type { Photo } from '@/lib/photos/types'
import { LignesRealisations, type ReponseListe } from './LignesRealisations'

const refresh = vi.fn()
vi.mock('next/navigation', async (orig) => ({
  ...(await orig<typeof import('next/navigation')>()),
  useRouter: () => ({ push: vi.fn(), refresh }),
}))

const photo = (nom: string, titre: string, sur: Partial<Photo> = {}) =>
  p({ publicId: `betapro/realisations/${nom}`, titre: { fr: titre, nl: titre }, metier: 'toiture', ...sur })

const A = photo('a', 'Toit en ardoises', { ordre: 1, surService: false })
const B = photo('b', 'Gouttières zinc', { ordre: 2, surRealisations: false })
const C = photo('c', 'Charpente', { ordre: 3 })
const D = photo('d', 'Lucarne', { ordre: 4, corbeilleLe: '2026-12-10T10:00:00.000Z' })
const E = photo('e', 'Salle de bain', { ordre: 5, metier: 'carrelage', surRealisations: false })

function rendre(vue: ListeOrdre, ecran: EcranAdmin, photos: Photo[] = [A, B, C, D, E], deplacer = vi.fn(async (): Promise<ReponseListe> => ({ etat: 'ok' }))) {
  render(<LignesRealisations photos={photos} vue={vue} ecran={ecran} deplacer={deplacer} demoVisibles vide="Rien ici." />)
  return deplacer
}

describe('LignesRealisations', () => {
  it('galerie : seulement les photos cochées pour la galerie, hors corbeille, avec le retour', () => {
    rendre({ liste: 'galerie', metier: null }, 'realisations')
    const lignes = screen.getAllByRole('listitem')
    expect(lignes).toHaveLength(2)
    expect(within(lignes[0]).getByText('Toit en ardoises')).toBeVisible()
    expect(within(lignes[1]).getByText('Charpente')).toBeVisible()
    expect(within(lignes[1]).getByText('Aussi sur : page Toiture')).toBeVisible()
    expect(within(lignes[0]).queryByText(/Aussi sur/)).toBeNull()
    expect(within(lignes[0]).getByText('Toiture')).toBeVisible()
    for (const l of lignes) expect(within(l).getAllByRole('link')[0].getAttribute('href')).toMatch(/\?retour=realisations$/)
  })

  it('page d’un service : les photos du métier cochées pour le service, sans répéter le métier', () => {
    rendre({ liste: 'service', metier: 'toiture' }, 'services/toiture')
    const lignes = screen.getAllByRole('listitem')
    expect(lignes.map((l) => within(l).getByRole('link').textContent)).toEqual([
      expect.stringContaining('Gouttières zinc'),
      expect.stringContaining('Charpente'),
    ])
    expect(within(lignes[1]).getByText('Aussi sur : galerie')).toBeVisible()
    expect(within(lignes[0]).queryByText(/Aussi sur/)).toBeNull()
    expect(screen.queryByText('Toiture')).toBeNull()
    expect(within(lignes[0]).getByRole('link').getAttribute('href')).toBe('/admin/realisations/b?retour=services/toiture')
  })

  it('flèches : « Monter » bloquée en premier, « Descendre » en dernier ; le clic passe la vue', async () => {
    const user = userEvent.setup()
    const vue = { liste: 'galerie', metier: null } as const
    const deplacer = rendre(vue, 'realisations')
    expect(screen.getByRole('button', { name: 'Monter « Toit en ardoises »' })).toHaveProperty('disabled', true)
    expect(screen.getByRole('button', { name: 'Descendre « Charpente »' })).toHaveProperty('disabled', true)
    await user.click(screen.getByRole('button', { name: 'Monter « Charpente »' }))
    expect(deplacer).toHaveBeenCalledWith('c', -1, vue)
    await waitFor(() => expect(refresh).toHaveBeenCalled())
  })

  it('liste vide : le texte donné', () => {
    rendre({ liste: 'service', metier: 'electricite' }, 'services/electricite')
    expect(screen.getByText('Rien ici.')).toBeVisible()
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
  })

  it('une session expirée est dite, avec le lien de reconnexion', async () => {
    const user = userEvent.setup()
    rendre({ liste: 'galerie', metier: null }, 'realisations', [A, C], vi.fn(async (): Promise<ReponseListe> => ({ etat: 'session_expiree' })))
    await user.click(screen.getByRole('button', { name: 'Descendre « Toit en ardoises »' }))
    expect((await screen.findByRole('alert')).textContent).toContain('Votre session a expiré.')
  })

  it('une démo masquée par PHOTOS_DEMO est « Masquée », avec « Démo »', () => {
    render(
      <LignesRealisations
        photos={[photo('z', 'Démo toit', { demo: true })]}
        vue={{ liste: 'galerie', metier: null }}
        ecran="realisations"
        deplacer={vi.fn()}
        demoVisibles={false}
        vide="Rien ici."
      />,
    )
    expect(screen.getByText('Masquée')).toBeVisible()
    expect(screen.getByText('Démo')).toBeVisible()
  })
})
