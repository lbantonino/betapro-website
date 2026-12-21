// @vitest-environment jsdom
import { IMAGES } from '@/content/images'
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { BandeauPage } from './BandeauPage'

beforeEach(() => vi.stubEnv('CLOUDINARY_CLOUD_NAME', 'demo'))

describe('BandeauPage', () => {
  it('centre le titre, le trait, l’introduction et les boutons', () => {
    render(
      <BandeauPage
        langue="fr"
        titre="Nos services"
        intro="Intro"
        images={IMAGES}
        image="services"
        actions={<a href="#rappel">Être rappelé</a>}
      />,
    )
    const bloc = screen.getByRole('heading', { level: 1, name: 'Nos services' }).parentElement!
    expect(bloc).toHaveClass('items-center', 'text-center')
    expect(screen.getByRole('link', { name: 'Être rappelé' }).parentElement).toHaveClass('justify-center')
  })

  it('pose la carte des coordonnées sous les boutons, centrée, son texte aligné à gauche', () => {
    render(
      <BandeauPage
        langue="fr"
        titre="Contact"
        images={IMAGES}
        image="contact"
        encart={<div data-testid="encart">Carte</div>}
      />,
    )
    const enveloppe = screen.getByTestId('encart').parentElement!
    expect(enveloppe).toHaveClass('text-left', 'max-w-[420px]', 'w-full')
  })

  it('sans photo, centre aussi le titre', () => {
    render(<BandeauPage langue="fr" titre="Mentions légales" images={IMAGES} />)
    expect(screen.getByRole('heading', { level: 1 }).parentElement).toHaveClass('text-center')
  })

  it('laisse la place à la barre flottante au-dessus du titre, avec ou sans photo', () => {
    const { unmount } = render(<BandeauPage langue="fr" titre="Mentions légales" images={IMAGES} />)
    const sansPhoto = screen.getByRole('heading', { level: 1 }).closest('.marges')!
    expect(sansPhoto.className).toMatch(/pt-\[calc\(var\(--sous-barre\)/)
    unmount()
    render(<BandeauPage langue="fr" titre="Nos services" images={IMAGES} image="services" />)
    const avecPhoto = screen.getByRole('heading', { level: 1 }).closest('.marges')!
    expect(avecPhoto.className).toMatch(/pt-\[calc\(var\(--sous-barre\)/)
  })
})
