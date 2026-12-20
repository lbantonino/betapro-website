// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { IMAGES } from '@/content/images'
import type { ChoixPhoto } from '@/lib/photosSite/choix'
import { ListePhotosSite } from './ListePhotosSite'

const choix = (publicId: string): ChoixPhoto => ({
  publicId,
  alt: { fr: 'Toit', nl: 'Dak' },
  altNlAVerifier: false,
  remplaceeLe: '2026-12-17T10:00:00.000Z',
  avant: null,
  aEffacer: [],
})

describe('ListePhotosSite', () => {
  it('montre les 3 groupes et les 14 photos, chacune vers sa fiche', () => {
    render(<ListePhotosSite choix={{}} />)
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.firstChild?.textContent)).toEqual(['Accueil', 'Pages', 'Métiers'])
    const liens = screen.getAllByRole('link')
    expect(liens).toHaveLength(14)
    expect(liens[0]).toHaveAttribute('href', '/admin/photos/heros')
    expect(screen.getByText('4 photos')).toBeVisible()
    expect(screen.getByText('2 photos')).toBeVisible()
    expect(screen.getByText('8 photos')).toBeVisible()
  })

  it('sans choix, toutes les photos sont des photos de démo', () => {
    render(<ListePhotosSite choix={{}} />)
    expect(screen.getAllByText('Photo de démo')).toHaveLength(14)
    expect(screen.queryByText('Votre photo')).toBeNull()
  })

  it('« Votre photo » seulement quand le choix n’est pas la photo de démo', () => {
    render(
      <ListePhotosSite
        choix={{ toiture: choix('essai/betapro/site/nouveau-toit'), carrelage: choix(IMAGES.carrelage.publicId) }}
      />,
    )
    const toiture = screen.getByRole('link', { name: /Toiture/ })
    expect(within(toiture).getByText('Votre photo')).toBeVisible()
    // Revenue à la photo de démo : elle redevient « de démo ».
    expect(within(screen.getByRole('link', { name: /Carrelage/ })).getByText('Photo de démo')).toBeVisible()
    expect(screen.getAllByText('Votre photo')).toHaveLength(1)
    expect(screen.getAllByText('Photo de démo')).toHaveLength(13)
  })
})
