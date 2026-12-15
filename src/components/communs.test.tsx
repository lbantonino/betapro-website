// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PageSite } from './PageSite'
import { Photo } from './Photo'

beforeEach(() => vi.stubEnv('CLOUDINARY_CLOUD_NAME', 'demo'))

describe('PageSite', () => {
  it('relie le sélecteur de langue à la même page', () => {
    render(
      <PageSite langue="fr" page="metier" metier="toiture" surPhoto galerieVisible={false}>
        <p>x</p>
      </PageSite>,
    )
    const nl = screen.getByRole('link', { name: 'NL' })
    expect(nl).toHaveAttribute('href', '/nl/diensten/dakwerken')
    expect(nl).toHaveAttribute('hreflang', 'nl-BE')
    expect(screen.getByRole('link', { name: 'FR' })).toHaveAttribute('aria-current', 'true')
  })

  it('cache Réalisations tant que la galerie est vide', () => {
    const { rerender } = render(
      <PageSite langue="fr" page="accueil" surPhoto galerieVisible={false}>
        <p>x</p>
      </PageSite>,
    )
    expect(screen.queryByRole('link', { name: 'Réalisations' })).toBeNull()
    rerender(
      <PageSite langue="fr" page="accueil" surPhoto galerieVisible>
        <p>x</p>
      </PageSite>,
    )
    expect(screen.getByRole('link', { name: 'Réalisations' })).toHaveAttribute('href', '/fr/realisations')
  })

  it('ouvre et ferme le menu mobile', async () => {
    const user = userEvent.setup()
    render(
      <PageSite langue="fr" page="accueil" surPhoto galerieVisible={false}>
        <p>x</p>
      </PageSite>,
    )
    const burger = screen.getByRole('button', { name: /menu/i })
    expect(burger).toHaveAttribute('aria-expanded', 'false')
    await user.click(burger)
    expect(burger).toHaveAttribute('aria-expanded', 'true')
    await user.keyboard('{Escape}')
    expect(burger).toHaveAttribute('aria-expanded', 'false')
    await user.click(burger)
    // jsdom ne sait pas changer de page : on garde le clic, sans la navigation
    document.addEventListener('click', (e) => e.preventDefault(), { once: true })
    await user.click(screen.getAllByRole('link', { name: 'Contact' }).at(-1)!)
    expect(burger).toHaveAttribute('aria-expanded', 'false')
  })

  it('relie la barre mobile au téléphone et au WhatsApp de Salvatore', () => {
    render(
      <PageSite langue="fr" page="accueil" surPhoto galerieVisible={false}>
        <p>x</p>
      </PageSite>,
    )
    expect(screen.getByText('Appeler').closest('a')).toHaveAttribute('href', 'tel:+32477492422')
    expect(screen.getByText('WhatsApp').closest('a')?.getAttribute('href')).toMatch(/^https:\/\/wa\.me\/32477492422/)
    expect(screen.getByRole('link', { name: 'Être rappelé' })).toHaveAttribute('href', '/fr/contact#rappel')
  })

  it('parle néerlandais sur les pages néerlandaises', () => {
    render(
      <PageSite langue="nl" page="contact" surPhoto={false} galerieVisible={false}>
        <p>x</p>
      </PageSite>,
    )
    expect(screen.getByRole('link', { name: 'Diensten' })).toHaveAttribute('href', '/nl/diensten')
    expect(screen.getByRole('link', { name: 'Teruggebeld worden' })).toHaveAttribute('href', '/nl/contact#rappel')
    expect(screen.getByRole('link', { name: 'Wettelijke vermeldingen' })).toHaveAttribute(
      'href',
      '/nl/wettelijke-vermeldingen',
    )
  })
})

describe('Photo', () => {
  it('sert la photo depuis Cloudinary, en plusieurs largeurs', () => {
    render(<Photo publicId="betapro/site/plans" alt="" largeurs={[480, 800]} />)
    const img = document.querySelector('img')!
    expect(img.getAttribute('srcset')).toContain('w_800/betapro/site/plans 800w')
    expect(img).toHaveAttribute('loading', 'lazy')
  })

  it('charge en priorité une photo du haut de page', () => {
    render(<Photo publicId="x" alt="" prioritaire />)
    const img = document.querySelector('img')!
    expect(img).not.toHaveAttribute('loading', 'lazy')
    expect(img).toHaveAttribute('fetchpriority', 'high')
  })
})
