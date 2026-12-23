import { describe, expect, it } from 'vitest'
import { stockageMemoire } from '@/lib/stockage'
import { limiteur } from './limiteur'

describe('limiteur', () => {
  it('autorise 5 demandes par heure et par adresse IP', async () => {
    const s = stockageMemoire()
    const l = limiteur(s, 'sel')
    const t = new Date('2026-12-21T10:05:00+01:00')
    for (let i = 0; i < 5; i++) expect(await l.autoriser('1.2.3.4', t)).toBe(true)
    expect(await l.autoriser('1.2.3.4', t)).toBe(false)
    expect(await l.autoriser('5.6.7.8', t)).toBe(true)
    expect(await l.autoriser('1.2.3.4', new Date('2026-12-21T11:01:00+01:00'))).toBe(true)
    expect((await s.lister('limites/')).join()).not.toContain('1.2.3.4')
  })

  it('tient la limite quand vingt demandes arrivent au même instant', async () => {
    const l = limiteur(stockageMemoire(), 'sel', 5)
    const t = new Date('2026-12-21T10:05:00+01:00')
    const reponses = await Promise.all(Array.from({ length: 20 }, () => l.autoriser('1.2.3.4', t)))
    expect(reponses.filter(Boolean)).toHaveLength(5)
  })

  it("range les compteurs par heure de Bruxelles, sans l'adresse en clair", async () => {
    const s = stockageMemoire()
    await limiteur(s, 'sel').autoriser('1.2.3.4', new Date('2026-12-21T10:05:00+01:00'))
    expect(await s.lister('limites/')).toEqual([expect.stringMatching(/^limites\/2026122110\/[0-9a-f]{16}-1$/)])
  })

  it('compte ensemble les demandes sans adresse connue', async () => {
    const l = limiteur(stockageMemoire(), 'sel', 1)
    const t = new Date('2026-12-21T10:05:00+01:00')
    expect(await l.autoriser(null, t)).toBe(true)
    expect(await l.autoriser(null, t)).toBe(false)
  })
})
