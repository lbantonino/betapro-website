import { describe, expect, it } from 'vitest'
import { normaliserTelephone } from './telephone'

describe('normaliserTelephone', () => {
  it('accepte les façons belges d’écrire un numéro', () => {
    expect(normaliserTelephone('0470 12 34 56')).toBe('+32470123456')
    expect(normaliserTelephone('0470/12.34.56')).toBe('+32470123456')
    expect(normaliserTelephone('+32 (0)470 12 34 56')).toBe('+32470123456')
    expect(normaliserTelephone('0032 470 12 34 56')).toBe('+32470123456')
    expect(normaliserTelephone('02 466 00 00')).toBe('+3224660000')
  })

  it('accepte un numéro étranger', () => {
    expect(normaliserTelephone('+33 6 12 34 56 78')).toBe('+33612345678')
  })

  it('refuse une saisie impossible', () => {
    for (const x of ['', '12345', 'abc', '0470 12 34 56 78 90', '+32 abc 12']) {
      expect(normaliserTelephone(x)).toBeNull()
    }
  })
})
