import { describe, expect, it } from 'vitest'
import { stockageMemoire } from '@/lib/stockage'
import { limiteur, plafondDuJour } from './limiteur'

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

  it('compte ensemble toutes les adresses IPv6 d’une même connexion', async () => {
    const l = limiteur(stockageMemoire(), 'sel', 1)
    const t = new Date('2026-12-21T10:05:00+01:00')
    expect(await l.autoriser('2a02:a03f:6b2a:d100::1', t)).toBe(true)
    expect(await l.autoriser('2A02:A03F:6B2A:D100:0:0:0:2', t)).toBe(false)
    expect(await l.autoriser('2a02:a03f:6b2a:d100:aaaa:bbbb:cccc:dddd', t)).toBe(false)
    expect(await l.autoriser('2a02:a03f:6b2a:d101::1', t)).toBe(true)
    expect(await l.autoriser('2a02:a03f::1', t)).toBe(true)
    expect(await l.autoriser('2a02:a03f:0:0:9::1', t)).toBe(false)
  })

  it('reconnaît une adresse IPv4 écrite à la façon d’une IPv6', async () => {
    const l = limiteur(stockageMemoire(), 'sel', 1)
    const t = new Date('2026-12-21T10:05:00+01:00')
    expect(await l.autoriser('1.2.3.4', t)).toBe(true)
    expect(await l.autoriser('::ffff:1.2.3.4', t)).toBe(false)
    expect(await l.autoriser('::ffff:1.2.3.5', t)).toBe(true)
  })
})

describe('plafondDuJour', () => {
  it('autorise un nombre fixe de fois par jour de Bruxelles, tout le monde confondu', async () => {
    const p = plafondDuJour(stockageMemoire(), 'photos', 2)
    expect(await p.autoriser(new Date('2026-12-21T00:10:00+01:00'))).toBe(true)
    expect(await p.autoriser(new Date('2026-12-21T12:00:00+01:00'))).toBe(true)
    expect(await p.autoriser(new Date('2026-12-21T23:50:00+01:00'))).toBe(false)
    expect(await p.autoriser(new Date('2026-12-22T00:10:00+01:00'))).toBe(true)
  })

  it('tient quand vingt demandes arrivent au même instant, et compte chaque usage à part', async () => {
    const s = stockageMemoire()
    const t = new Date('2026-12-21T10:05:00+01:00')
    const photos = plafondDuJour(s, 'photos', 3)
    const reponses = await Promise.all(Array.from({ length: 20 }, () => photos.autoriser(t)))
    expect(reponses.filter(Boolean)).toHaveLength(3)
    expect(await plafondDuJour(s, 'accuses', 1).autoriser(t)).toBe(true)
  })

  it('range ses compteurs de façon que l’entretien les efface le lendemain, pas avant', async () => {
    const s = stockageMemoire()
    await plafondDuJour(s, 'photos', 1).autoriser(new Date('2026-12-21T10:05:00+01:00'))
    const [cle] = await s.lister('limites/')
    expect(cle.split('/')[1] < '2026122123').toBe(false)
    expect(cle.split('/')[1] < '2026122200').toBe(true)
  })
})
