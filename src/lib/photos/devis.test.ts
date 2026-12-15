import { beforeEach, describe, expect, it, vi } from 'vitest'
import { v2 as cloudinary } from 'cloudinary'
import { listerPhotosDevis, signerEnvoiDevis, urlPhotoDevis } from './devis'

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

describe('listerPhotosDevis', () => {
  it('regroupe les photos par demande, avec la plus récente, sur toutes les pages', async () => {
    const autre = '7a1d3c5e-2b4f-4a6c-8d9e-0f1a2b3c4d5e'
    const resources = vi
      .spyOn(cloudinary.api, 'resources')
      .mockResolvedValueOnce({
        resources: [
          { public_id: `betapro/demandes/${id}/a`, created_at: '2026-11-01T10:00:00Z' },
          { public_id: `betapro/demandes/${id}/b`, created_at: '2026-11-03T10:00:00Z' },
        ],
        next_cursor: 'page-2',
      })
      .mockResolvedValueOnce({
        resources: [{ public_id: `betapro/demandes/${autre}/c`, created_at: '2026-12-01T10:00:00Z' }],
      })
    expect(await listerPhotosDevis()).toEqual([
      { idDemande: id, creeLe: new Date('2026-11-03T10:00:00Z') },
      { idDemande: autre, creeLe: new Date('2026-12-01T10:00:00Z') },
    ])
    expect(resources).toHaveBeenCalledTimes(2)
    expect(resources.mock.calls[0][0]).toMatchObject({ type: 'authenticated', prefix: 'betapro/demandes/' })
    expect(resources.mock.calls[1][0]).toMatchObject({ next_cursor: 'page-2' })
  })

  it('ne liste rien quand Cloudinary n’est pas configuré', async () => {
    vi.stubEnv('CLOUDINARY_API_SECRET', '')
    expect(await listerPhotosDevis()).toEqual([])
  })
})
