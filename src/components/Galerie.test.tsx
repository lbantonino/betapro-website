// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react'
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
    await user.click(screen.getByRole('button', { name: 'Filtrer par métier Tout' }))
    await user.click(screen.getByRole('button', { name: 'Toiture' }))
    expect(screen.getAllByRole('figure')).toHaveLength(1)
    expect(window.location.search).toBe('?metier=toiture')
    await user.click(screen.getByRole('button', { name: 'Filtrer par métier Toiture' }))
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
    await user.click(screen.getByRole('button', { name: 'Photo précédente' }))
    expect(dialog).toHaveTextContent('A')
  })

  it('montre la photo avec son titre et sa légende à côté, et une flèche de chaque côté', async () => {
    const user = userEvent.setup()
    render(
      <Galerie
        langue="fr"
        photos={[
          p({ titre: { fr: 'Salle de bain', nl: 'Badkamer' }, legende: { fr: 'Marbre clair, douche à l’italienne', nl: 'x' } }),
          p({ titre: { fr: 'Cuisine', nl: 'Keuken' }, legende: { fr: '', nl: '' } }),
        ]}
      />,
    )
    await user.click(screen.getByRole('button', { name: /agrandir Salle de bain/i }))
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByRole('heading', { name: 'Salle de bain' })).toBeVisible()
    expect(within(dialog).getByText('Marbre clair, douche à l’italienne')).toBeVisible()
    expect(within(dialog).getByRole('button', { name: 'Photo précédente' })).toBeVisible()
    await user.click(within(dialog).getByRole('button', { name: 'Photo suivante' }))
    expect(within(dialog).getByRole('heading', { name: 'Cuisine' })).toBeVisible()
    expect(within(dialog).getByRole('img', { name: 'Cuisine' })).toBeVisible()
  })

  it('range les métiers dans un menu déroulant, qui se ferme au choix, avec Échap et en cliquant ailleurs', async () => {
    const user = userEvent.setup()
    render(<Galerie langue="fr" photos={photos()} />)
    const bouton = () => screen.getByRole('button', { name: /^Filtrer par métier/ })
    expect(bouton()).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('button', { name: 'Toiture' })).toBeNull()
    await user.click(bouton())
    expect(bouton()).toHaveAttribute('aria-expanded', 'true')
    const menu = screen.getByRole('group', { name: 'Filtrer par métier' })
    expect(within(menu).getAllByRole('button').map((b) => b.textContent)).toEqual(['Tout', 'Toiture', 'Carrelage'])
    expect(within(menu).getByRole('button', { name: 'Tout' })).toHaveAttribute('aria-pressed', 'true')
    await user.keyboard('{Escape}')
    expect(bouton()).toHaveAttribute('aria-expanded', 'false')
    expect(bouton()).toHaveFocus()
    await user.click(bouton())
    fireEvent.pointerDown(document.body)
    expect(bouton()).toHaveAttribute('aria-expanded', 'false')
    await user.click(bouton())
    await user.click(screen.getByRole('button', { name: 'Carrelage' }))
    expect(bouton()).toHaveAttribute('aria-expanded', 'false')
    expect(bouton()).toHaveAccessibleName('Filtrer par métier Carrelage')
    expect(bouton()).toHaveFocus()
  })

  it('donne au menu la largeur du plus long métier, en gardant chaque nom dans le bouton, invisible', () => {
    render(<Galerie langue="fr" photos={photos()} />)
    const gabarits = screen.getByRole('button', { name: /^Filtrer par métier/ }).querySelectorAll('.invisible')
    expect([...gabarits].map((g) => g.textContent)).toEqual(['Tout', 'Toiture', 'Carrelage'])
    for (const g of gabarits) expect(g).toHaveAttribute('aria-hidden', 'true')
  })

  it('filtre aussi avec une liste déroulante, celle du téléphone', async () => {
    const user = userEvent.setup()
    render(<Galerie langue="fr" photos={photos()} />)
    const liste = screen.getByRole('combobox', { name: 'Filtrer par métier' })
    expect(within(liste).getAllByRole('option').map((o) => o.textContent)).toEqual(['Tout', 'Toiture', 'Carrelage'])
    await user.selectOptions(liste, 'Toiture')
    expect(screen.getAllByRole('figure')).toHaveLength(1)
    expect(window.location.search).toBe('?metier=toiture')
    expect(screen.getByRole('button', { name: 'Filtrer par métier Toiture' })).toBeVisible()
    await user.selectOptions(liste, 'Tout')
    expect(window.location.search).toBe('')
    expect(screen.getAllByRole('figure')).toHaveLength(2)
  })

  it("reprend le filtre de l'adresse, et prévient quand le métier n'a pas de photo", async () => {
    window.history.replaceState(null, '', '/nl/realisaties?metier=tegelwerk')
    const { unmount } = render(<Galerie langue="nl" photos={photos()} />)
    expect(screen.getAllByRole('figure')).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Filteren op vakgebied Tegelwerk' })).toBeVisible()
    expect(screen.getByRole('combobox', { name: 'Filteren op vakgebied' })).toHaveDisplayValue('Tegelwerk')
    unmount()
    window.history.replaceState(null, '', '/nl/realisaties?metier=dakwerken&x=1')
    render(<Galerie langue="nl" photos={[p({ metier: 'carrelage' })]} />)
    expect(screen.queryAllByRole('figure')).toHaveLength(0)
    expect(screen.getByRole('status')).toBeVisible()
  })
})
