import { describe, expect, it } from 'vitest'
import { stockageMemoire } from '../stockage'
import { CLE_COORDONNEES, lireCoordonnees, type CoordonneesEnregistrees } from './magasin'

describe('lireCoordonnees', () => {
  it('rend null quand rien n’est enregistré', async () => {
    expect(await lireCoordonnees(stockageMemoire())).toBeNull()
  })

  it('rend la valeur enregistrée telle quelle', async () => {
    const s = stockageMemoire()
    const v: CoordonneesEnregistrees = {
      telephoneE164: '+3221234567',
      whatsappE164: null,
      email: 'a@b.be',
      adresse: 'Rue 1',
      codePostal: '1000',
      commune: 'Bruxelles',
      horaires: { fr: 'x', nl: 'y' },
      horairesNlAVerifier: true,
      modifieLe: '2026-12-21T10:00:00.000Z',
    }
    await s.ecrire(CLE_COORDONNEES, v)
    expect(await lireCoordonnees(s)).toEqual(v)
  })
})
