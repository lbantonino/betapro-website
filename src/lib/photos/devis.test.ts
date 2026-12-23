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
  it('signe des envois privés dans le dossier de la demande', () => {
    const [s] = signerEnvoiDevis(id, 1, new Date('2026-12-21T09:00:00Z'))
    expect(s).toMatchObject({
      cloudName: 'demo',
      apiKey: '123456',
      dossier: `betapro/demandes/${id}`,
      type: 'authenticated',
      timestamp: 1797843600,
    })
  })

  it('donne une signature par photo, valable pour cette seule photo', () => {
    const signatures = signerEnvoiDevis(id, 3, new Date('2026-12-21T09:00:00Z'))
    expect(signatures).toHaveLength(3)
    expect(new Set(signatures.map((s) => s.publicId)).size).toBe(3)
    for (const s of signatures) {
      expect(s.publicId).toMatch(/^[\w-]{20,}$/)
      expect(s.signature).toBe(
        cloudinary.utils.api_sign_request(
          {
            allowed_formats: s.formats,
            folder: s.dossier,
            overwrite: 'false',
            public_id: s.publicId,
            timestamp: s.timestamp,
            transformation: s.transformation,
            type: 'authenticated',
          },
          'secret-de-test',
        ),
      )
    }
  })

  it('fait effacer la position GPS par Cloudinary : la photo est prise chez le client', () => {
    const [s] = signerEnvoiDevis(id, 1, new Date('2026-12-21T09:00:00Z'))
    expect(s.transformation.split(',')).toContain('fl_force_strip')
  })

  it("refuse un identifiant qui n'est pas un UUID", () => {
    expect(() => signerEnvoiDevis('../x', 1, new Date())).toThrow()
  })

  it('refuse un nombre de photos qui n’est pas entre 1 et 5', () => {
    for (const nombre of [0, -1, 6, 1.5, NaN, Infinity, '3' as unknown as number]) {
      expect(() => signerEnvoiDevis(id, nombre, new Date())).toThrow()
    }
    expect(signerEnvoiDevis(id, 5, new Date())).toHaveLength(5)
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
