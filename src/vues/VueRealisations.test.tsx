// @vitest-environment jsdom
import { IMAGES } from '@/content/images'
import { render } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { VueRealisations } from './VueRealisations'

beforeEach(() => vi.stubEnv('CLOUDINARY_CLOUD_NAME', 'demo'))

describe('VueRealisations', () => {
  it('affiche la photo « realisations » dans le bandeau du haut', () => {
    const { container } = render(<VueRealisations langue="fr" photos={[]} images={IMAGES} />)
    const img = container.querySelector('header img, section img, img')
    expect(img).not.toBeNull()
    expect(img?.getAttribute('alt')).toBe(IMAGES.realisations.alt.fr)
    expect(decodeURIComponent(img?.getAttribute('src') ?? '')).toContain(IMAGES.realisations.publicId)
  })

  it('laisse de l’air entre la photo du haut et le filtre', () => {
    const { container } = render(<VueRealisations langue="fr" photos={[]} images={IMAGES} />)
    expect(container.lastElementChild).toHaveClass('pt-12', 'md:pt-20')
  })
})
