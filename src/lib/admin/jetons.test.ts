import { describe, expect, it } from 'vitest'
import { empreinte, nouveauJeton } from './jetons'

describe('jetons', () => {
  it('crée un jeton base64url de 43 caractères, différent à chaque fois', () => {
    const j = nouveauJeton()
    expect(j).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(nouveauJeton()).not.toBe(j)
  })

  it('calcule une empreinte SHA-256 stable en hexadécimal', () => {
    const j = nouveauJeton()
    expect(empreinte(j)).toMatch(/^[0-9a-f]{64}$/)
    expect(empreinte(j)).toBe(empreinte(j))
    expect(empreinte('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  })
})
