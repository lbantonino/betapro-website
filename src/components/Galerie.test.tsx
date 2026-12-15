// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { p } from '@/lib/photos/essai'
import { Galerie } from './Galerie'

beforeEach(() => {
  vi.stubEnv('CLOUDINARY_CLOUD_NAME', 'demo')
  window.history.replaceState(null, '', '/fr/realisations')
})

const photos = () => [
  p({ metier: 'toiture', titre: { fr: 'A', nl: 'A' } }),
  p({ metier: 'carrelage', titre: { fr: 'B', nl: 'B' } }),
]

describe('Galerie', () => {
  it('filtre par métier, ouvre la visionneuse et y navigue', async () => {
    const user = userEvent.setup()
    render(<Galerie langue="fr" photos={photos()} />)
    expect(screen.getAllByRole('button', { name: /Toiture|Carrelage|Tout/ })).toHaveLength(3)
    await user.click(screen.getByRole('button', { name: 'Toiture' }))
    expect(screen.getAllByRole('figure')).toHaveLength(1)
    expect(window.location.search).toBe('?metier=toiture')
    await user.click(screen.getByRole('button', { name: 'Tout' }))
    expect(window.location.search).toBe('')
    await user.click(screen.getByRole('button', { name: /agrandir A/i }))
    expect(screen.getByRole('dialog')).toHaveTextContent('A')
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true')
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('dialog')).toHaveTextContent('B')
    expect(screen.getByRole('dialog').querySelector('img')!.getAttribute('src')).toContain('w_2000')
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('button', { name: /agrandir A/i })).toHaveFocus()
    await user.click(screen.getByRole('button', { name: /agrandir A/i }))
    const dialog = screen.getByRole('dialog')
    fireEvent.pointerDown(dialog, { clientX: 300 })
    fireEvent.pointerUp(dialog, { clientX: 200 })
    expect(dialog).toHaveTextContent('B')
    await user.click(screen.getByRole('button', { name: 'Précédente' }))
    expect(dialog).toHaveTextContent('A')
  })

  it("reprend le filtre de l'adresse, et prévient quand le métier n'a pas de photo", async () => {
    window.history.replaceState(null, '', '/nl/realisaties?metier=tegelwerk')
    const { unmount } = render(<Galerie langue="nl" photos={photos()} />)
    expect(screen.getAllByRole('figure')).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Tegelwerk' })).toHaveAttribute('aria-pressed', 'true')
    unmount()
    window.history.replaceState(null, '', '/nl/realisaties?metier=dakwerken&x=1')
    render(<Galerie langue="nl" photos={[p({ metier: 'carrelage' })]} />)
    expect(screen.queryAllByRole('figure')).toHaveLength(0)
    expect(screen.getByRole('status')).toBeVisible()
  })
})
