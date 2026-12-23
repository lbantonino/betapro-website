import { beforeEach, describe, expect, it, vi } from 'vitest'
import { srcSetImage, urlImage, urlImagePartage } from './url'

beforeEach(() => vi.stubEnv('CLOUDINARY_CLOUD_NAME', 'demo'))

describe('urlImage', () => {
  it('demande une image recadrée, au bon format et à la bonne qualité', () => {
    expect(urlImage('betapro/site/plans', { largeur: 800, hauteur: 600 })).toBe(
      'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_fill,g_auto,w_800,h_600/betapro/site/plans',
    )
    expect(urlImage('x', { largeur: 480 })).toBe(
      'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_fill,g_auto,w_480/x',
    )
  })

  it('sans recadrage, ne demande jamais de hauteur : Cloudinary écraserait la photo', () => {
    expect(urlImage('x', { largeur: 184, hauteur: 138, sansRecadrage: true })).toBe(
      'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_184/x',
    )
  })
})

describe('urlImagePartage', () => {
  it('pose le calque de la langue sur la photo recadrée en 1200 × 630, en JPEG', () => {
    expect(urlImagePartage('betapro/site/maison', 'fr')).toBe(
      'https://res.cloudinary.com/demo/image/upload/c_fill,g_auto,w_1200,h_630/l_betapro:marque:calque-partage-2-fr/fl_layer_apply,g_center/f_jpg,q_auto/betapro/site/maison',
    )
    expect(urlImagePartage('betapro/site/maison', 'nl')).toContain('/l_betapro:marque:calque-partage-2-nl/')
  })
})

describe('srcSetImage', () => {
  it('liste une adresse par largeur', () => {
    expect(srcSetImage('x', [480, 800])).toBe(
      'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_fill,g_auto,w_480/x 480w, https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_fill,g_auto,w_800/x 800w',
    )
  })

  it('peut demander des photos plus larges que la largeur annoncée', () => {
    expect(srcSetImage('x', [400], undefined, true, 1.5)).toBe('https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_600/x 400w')
  })

  it('garde un rapport largeur sur hauteur', () => {
    expect(srcSetImage('x', [400], 2)).toBe(
      'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_fill,g_auto,w_400,h_200/x 400w',
    )
  })
})
