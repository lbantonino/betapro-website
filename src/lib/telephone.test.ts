import { describe, expect, it } from 'vitest'
import { formaterTelephone, normaliserTelephone, telephoneBelge } from './telephone'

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

describe('formaterTelephone', () => {
  it('écrit un mobile, un fixe à 8 chiffres et un autre fixe', () => {
    expect(formaterTelephone('+32477492432')).toBe('+32 477 49 24 32')
    expect(formaterTelephone('+3221234567')).toBe('+32 2 123 45 67')
    expect(formaterTelephone('+3210123456')).toBe('+32 10 12 34 56')
  })
})

describe('telephoneBelge', () => {
  it('accepte un fixe ou un mobile belge, quelle que soit la façon de l’écrire', () => {
    expect(telephoneBelge('0470 12 34 56')).toBe('+32470123456')
    expect(telephoneBelge('+32 2 123 45 67')).toBe('+3221234567')
    expect(telephoneBelge('0032 470 12 34 56')).toBe('+32470123456')
  })

  it('refuse un numéro étranger, incomplet ou impossible', () => {
    for (const x of ['+33 6 12 34 56 78', '470123456', '12', '', 'abc', '+32 0 123 45 67']) {
      expect(telephoneBelge(x)).toBeNull()
    }
  })
})
