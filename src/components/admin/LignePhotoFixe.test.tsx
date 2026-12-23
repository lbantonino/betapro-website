// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { IMAGES } from '@/content/images'
import type { ChoixPhoto } from '@/lib/photosSite/choix'
import { LignePhotoFixe } from './LignePhotoFixe'

const choix = (publicId: string): ChoixPhoto => ({
  publicId,
  alt: { fr: 'Toit', nl: 'Dak' },
  altNlAVerifier: false,
  remplaceeLe: '2026-12-17T10:00:00.000Z',
  avant: null,
  aEffacer: [],
})

describe('LignePhotoFixe', () => {
  it('mène à la fiche avec le retour vers l’écran courant et dit où la photo apparaît aussi', () => {
    render(<LignePhotoFixe cle="toiture" choix={undefined} ecran="services/toiture" />)
    const lien = screen.getByRole('link')
    expect(lien.getAttribute('href')).toBe('/admin/photos/toiture?retour=services/toiture')
    expect(
      screen.getByText('Aussi sur : tuile de l’accueil, carte « Un seul service » de l’accueil, menu du site, page Services'),
    ).toBeVisible()
    expect(screen.getByText('Toiture')).toBeVisible()
  })

  it('« Photo de démo » sans choix, « Votre photo » avec une autre photo', () => {
    const { rerender } = render(<LignePhotoFixe cle="toiture" choix={undefined} ecran="accueil" />)
    expect(screen.getByText('Photo de démo')).toBeVisible()
    rerender(<LignePhotoFixe cle="toiture" choix={choix('essai/betapro/site/nouveau-toit')} ecran="accueil" />)
    expect(screen.getByText('Votre photo')).toBeVisible()
    rerender(<LignePhotoFixe cle="toiture" choix={choix(IMAGES.toiture.publicId)} ecran="accueil" />)
    expect(screen.getByText('Photo de démo')).toBeVisible()
  })

  it('aucun « Aussi sur » quand la photo n’est nulle part ailleurs', () => {
    render(<LignePhotoFixe cle="realisations" choix={undefined} ecran="realisations" />)
    expect(screen.queryByText(/Aussi sur/)).toBeNull()
  })
})
