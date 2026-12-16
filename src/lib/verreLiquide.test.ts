import { describe, expect, it } from 'vitest'
import { carteDeplacement, verreLiquidePossible } from './verreLiquide'

const LARGEUR = 400
const HAUTEUR = 96
const carte = carteDeplacement(LARGEUR, HAUTEUR, 20, 36)
const pixel = (x: number, y: number) => Array.from(carte.slice((y * LARGEUR + x) * 4, (y * LARGEUR + x) * 4 + 4))

describe('carteDeplacement', () => {
  it('donne un pixel par point du bandeau', () => {
    expect(carte).toHaveLength(LARGEUR * HAUTEUR * 4)
  })

  it('laisse le milieu du bandeau intact', () => {
    expect(pixel(200, 48)).toEqual([128, 128, 128, 255])
  })

  it('tire la photo vers l’intérieur sur les quatre bords', () => {
    const [gauche, droite, haut, bas] = [pixel(0, 48), pixel(LARGEUR - 1, 48), pixel(200, 0), pixel(200, HAUTEUR - 1)]
    expect(gauche[0]).toBeGreaterThan(240)
    expect(droite[0]).toBeLessThan(16)
    expect(haut[1]).toBeGreaterThan(240)
    expect(bas[1]).toBeLessThan(16)
    expect([gauche[1], droite[1], haut[0], bas[0]]).toEqual([128, 128, 128, 128])
  })

  it('tord autant les bords opposés', () => {
    expect(pixel(0, 48)[0] - 128).toBeCloseTo(128 - pixel(LARGEUR - 1, 48)[0], -0.5)
    expect(pixel(200, 0)[1] - 128).toBeCloseTo(128 - pixel(200, HAUTEUR - 1)[1], -0.5)
  })

  it('tord de moins en moins en s’éloignant du bord', () => {
    const [bord, proche, loin] = [pixel(0, 48)[0], pixel(10, 48)[0], pixel(30, 48)[0]]
    expect(bord).toBeGreaterThan(proche)
    expect(proche).toBeGreaterThan(loin)
    expect(pixel(36, 48)[0]).toBe(128)
  })

  it('suit l’arrondi du coin', () => {
    const [r, g] = pixel(2, 2)
    expect(r).toBeGreaterThan(128)
    expect(g).toBeGreaterThan(128)
  })
})

describe('verreLiquidePossible', () => {
  it('ne l’active que dans les navigateurs Chromium (Chrome, Edge, Android)', () => {
    expect(verreLiquidePossible({ userAgentData: { brands: [{ brand: 'Chromium', version: '140' }] } })).toBe(true)
    expect(verreLiquidePossible({ userAgentData: { brands: [{ brand: 'Microsoft Edge', version: '140' }] } })).toBe(
      false,
    )
    expect(verreLiquidePossible({})).toBe(false)
    expect(verreLiquidePossible(undefined)).toBe(false)
  })
})
