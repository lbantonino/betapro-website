import { beforeEach, describe, expect, it, vi } from 'vitest'
import { limiteur, plafondDuJour } from '@/lib/anti-spam/limiteur'
import type { SignatureEnvoi } from '@/lib/photos/types'
import { stockageMemoire, type StockageJson } from '@/lib/stockage'
import { signerPhotosDevis, type DependancesPhotos } from './photos'

const ID = '3f9c2b1e-8a7d-4c6b-9e5f-1a2b3c4d5e6f'
const SIGNATURES = [{ publicId: 'a' }] as SignatureEnvoi[]
const maintenant = new Date('2026-12-21T09:00:00Z')

let limites: StockageJson
let deps: DependancesPhotos

beforeEach(() => {
  limites = stockageMemoire()
  deps = {
    verifierJeton: vi.fn(async (jeton: string) => jeton === 'bon'),
    limiteur: limiteur(limites, 'sel:photos', 2),
    plafond: plafondDuJour(limites, 'photos-devis', 3),
    maintenant: () => maintenant,
    signer: vi.fn(() => SIGNATURES),
  }
})

describe('signerPhotosDevis', () => {
  it('signe pour un visiteur que l’anti-robot a reconnu', async () => {
    expect(await signerPhotosDevis(ID, 1, 'bon', '1.1.1.1', deps)).toBe(SIGNATURES)
    expect(deps.verifierJeton).toHaveBeenCalledWith('bon', '1.1.1.1')
    expect(deps.signer).toHaveBeenCalledWith(ID, 1, maintenant)
  })

  it('refuse un robot avant tout : aucune signature, aucune place prise', async () => {
    await expect(signerPhotosDevis(ID, 1, '', '1.1.1.1', deps)).rejects.toThrow('anti_spam')
    expect(deps.signer).not.toHaveBeenCalled()
    expect(await limites.lister('')).toEqual([])
  })

  it('s’arrête à la limite de la connexion, puis au plafond du jour', async () => {
    await signerPhotosDevis(ID, 1, 'bon', '1.1.1.1', deps)
    await signerPhotosDevis(ID, 1, 'bon', '1.1.1.1', deps)
    await expect(signerPhotosDevis(ID, 1, 'bon', '1.1.1.1', deps)).rejects.toThrow('trop_de_demandes')
    await signerPhotosDevis(ID, 1, 'bon', '2.2.2.2', deps)
    await expect(signerPhotosDevis(ID, 1, 'bon', '3.3.3.3', deps)).rejects.toThrow('trop_de_demandes')
    expect(deps.signer).toHaveBeenCalledTimes(3)
  })
})
