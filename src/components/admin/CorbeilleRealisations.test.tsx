// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { p } from '@/lib/photos/essai'
import { CorbeilleRealisations } from './CorbeilleRealisations'

const refresh = vi.fn()
vi.mock('next/navigation', async (orig) => ({
  ...(await orig<typeof import('next/navigation')>()),
  useRouter: () => ({ push: vi.fn(), refresh }),
}))

const MAINTENANT = new Date('2026-12-18T10:00:00.000Z')
const photo = (nom: string, titre: string, corbeilleLe: string | null) =>
  p({ publicId: `betapro/realisations/${nom}`, titre: { fr: titre, nl: titre }, corbeilleLe })

function rendre(photos: ReturnType<typeof p>[], gardees: string[] = []) {
  const restaurer = vi.fn(async () => ({ etat: 'ok' as const }))
  render(<CorbeilleRealisations photos={photos} restaurer={restaurer} maintenant={MAINTENANT} gardees={gardees} />)
  return restaurer
}

describe('CorbeilleRealisations', () => {
  it('ne montre que les photos à la corbeille ; « Restaurer » appelle l’action', async () => {
    const user = userEvent.setup()
    const restaurer = rendre([photo('a', 'En ligne', null), photo('d', 'Salle de bain grise', '2026-12-10T10:00:00.000Z')])
    expect(screen.queryByText('En ligne')).toBeNull()
    expect(screen.getByText('Effacée pour de bon après le 9 janvier 2027')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Restaurer' }))
    expect(restaurer).toHaveBeenCalledWith('d')
    expect(refresh).toHaveBeenCalled()
  })

  it('une photo qui sert de fond est « Gardée » ; passé 30 jours, plus de « Restaurer »', () => {
    rendre(
      [photo('f', 'Façade ouest', '2026-11-01T10:00:00.000Z'), photo('g', 'Toit plat', '2026-11-01T10:00:00.000Z')],
      ['betapro/realisations/f'],
    )
    const gardee = screen.getByText('Façade ouest').closest('div')!
    expect(within(gardee).getByText("Gardée tant qu'elle sert de fond")).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Restaurer' })).toBeNull()
    expect(within(screen.getByText('Toit plat').closest('div')!).getByText('Ne peut plus être restaurée.')).toBeVisible()
  })

  it('rappelle la règle des 30 jours sous la liste', () => {
    rendre([photo('d', 'Salle de bain grise', '2026-12-10T10:00:00.000Z')])
    expect(screen.getByText('Une photo supprimée quitte le site tout de suite. Vous pouvez la restaurer pendant 30 jours.')).toBeVisible()
  })

  it('sans photo à la corbeille : « La corbeille est vide. »', () => {
    rendre([photo('a', 'En ligne', null)])
    expect(screen.getByText('La corbeille est vide.')).toBeVisible()
  })
})
