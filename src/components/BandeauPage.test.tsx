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

  it('sur ordinateur, met le texte à gauche et la carte à droite ; sans carte, tout reste centré', () => {
    const { unmount } = render(
      <BandeauPage langue="fr" titre="Contact" images={IMAGES} image="contact" actions={<a href="#x">Bouton</a>} encart={<p>Carte</p>} />,
    )
    const bloc = () => screen.getByRole('heading', { level: 1 }).parentElement!
    expect(bloc()).toHaveClass('lg:items-start', 'lg:text-left')
    expect(bloc().parentElement).toHaveClass('lg:flex-row', 'lg:justify-between')
    expect(screen.getByRole('link', { name: 'Bouton' }).parentElement).toHaveClass('lg:justify-start')
    unmount()
    render(<BandeauPage langue="fr" titre="Nos services" images={IMAGES} image="services" />)
    expect(bloc().className).not.toMatch(/lg:/)
    expect(bloc().parentElement).not.toHaveClass('lg:flex-row')
  })

  it('sans photo, centre aussi le titre', () => {
    render(<BandeauPage langue="fr" titre="Mentions légales" images={IMAGES} />)
    expect(screen.getByRole('heading', { level: 1 }).parentElement).toHaveClass('text-center')
  })

  it('pose une ombre légère sous le titre et l’introduction, sur une photo seulement', () => {
    const { unmount } = render(
      <BandeauPage langue="fr" titre="Nos services" intro="Intro" images={IMAGES} image="services" actions={<a href="#x">Bouton</a>} />,
    )
    expect(screen.getByRole('heading', { level: 1 }).className).toMatch(/text-shadow/)
    expect(screen.getByText('Intro').className).toMatch(/text-shadow/)
    // Les boutons gardent un texte net.
    expect(screen.getByRole('link', { name: 'Bouton' }).closest('[class*="text-shadow"]')).toBeNull()
    unmount()
    render(<BandeauPage langue="fr" titre="Mentions légales" intro="Intro" images={IMAGES} />)
    expect(screen.getByText('Intro').className).not.toMatch(/text-shadow/)
  })

  it('laisse la place à la barre du haut au-dessus du titre, avec ou sans photo', () => {
    const { unmount } = render(<BandeauPage langue="fr" titre="Mentions légales" images={IMAGES} />)
    const sansPhoto = screen.getByRole('heading', { level: 1 }).closest('.marges')!
    expect(sansPhoto.className).toMatch(/pt-\[calc\(var\(--barre\)/)
    unmount()
    render(<BandeauPage langue="fr" titre="Nos services" images={IMAGES} image="services" />)
    const avecPhoto = screen.getByRole('heading', { level: 1 }).closest('.marges')!
    expect(avecPhoto.className).toMatch(/pt-\[calc\(var\(--barre\)/)
  })
})
