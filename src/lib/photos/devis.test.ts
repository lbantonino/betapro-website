import { beforeEach, describe, expect, it, vi } from 'vitest'
import { v2 as cloudinary } from 'cloudinary'
import { signerEnvoiDevis, urlPhotoDevis } from './devis'

const id = '3f9c2b1e-8a7d-4c6b-9e5f-1a2b3c4d5e6f'

beforeEach(() => {
  vi.stubEnv('CLOUDINARY_CLOUD_NAME', 'demo')
  vi.stubEnv('CLOUDINARY_API_KEY', '123456')
  vi.stubEnv('CLOUDINARY_API_SECRET', 'secret-de-test')
})

describe('signerEnvoiDevis', () => {
  it('signe un envoi privé dans le dossier de la demande', () => {
    const s = signerEnvoiDevis(id, new Date('2026-12-21T09:00:00Z'))
    expect(s).toMatchObject({
      cloudName: 'demo',
      apiKey: '123456',
      dossier: `betapro/demandes/${id}`,
      type: 'authenticated',
      timestamp: 1797843600,
    })
    expect(s.signature).toBe(
      cloudinary.utils.api_sign_request(
        { allowed_formats: s.formats, folder: s.dossier, timestamp: s.timestamp, type: 'authenticated' },
        'secret-de-test',
      ),
    )
  })

  it("refuse un identifiant qui n'est pas un UUID", () => {
    expect(() => signerEnvoiDevis('../x', new Date())).toThrow()
  })
})

describe('urlPhotoDevis', () => {
  it('donne une adresse signée vers une photo privée', () => {
    const url = urlPhotoDevis(`betapro/demandes/${id}/abc`)
    expect(url).toContain('https://res.cloudinary.com/demo/image/authenticated/')
    expect(url).toMatch(/\/s--[\w-]+--\//)
    expect(url).toContain(`betapro/demandes/${id}/abc`)
  })
})
