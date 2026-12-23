import { beforeEach, describe, expect, it, vi } from 'vitest'
import { v2 as cloudinary } from 'cloudinary'
import { espaceAdmin } from './espace'
import { signerEnvoiAdmin } from './signature'

beforeEach(() => {
  vi.stubEnv('CLOUDINARY_CLOUD_NAME', 'demo')
  vi.stubEnv('CLOUDINARY_API_KEY', '123456')
  vi.stubEnv('CLOUDINARY_API_SECRET', 'secret-de-test')
})

describe('signerEnvoiAdmin', () => {
  it("signe un envoi public dans le dossier du site de l'espace", () => {
    const s = signerEnvoiAdmin('site', espaceAdmin({}), new Date('2026-12-18T10:00:00Z'))
    expect(s.dossier).toBe('essai/betapro/site')
    expect(s.type).toBe('upload')
    expect(s.cloudName).toBe('demo')
    expect(s.signature).toBe(
      cloudinary.utils.api_sign_request(
        {
          allowed_formats: s.formats,
          folder: s.dossier,
          timestamp: s.timestamp,
          transformation: s.transformation,
          type: 'upload',
        },
        'secret-de-test',
      ),
    )
  })

  it("fait effacer la position GPS de la photo par Cloudinary : ces photos sont publiques, et un chantier est l'adresse de quelqu'un", () => {
    const s = signerEnvoiAdmin('realisations', espaceAdmin({}), new Date('2026-12-18T10:00:00Z'))
    expect(s.transformation.split(',')).toEqual(expect.arrayContaining(['fl_force_strip', 'f_jpg', 'c_limit']))
  })

  it('range les réalisations dans leur dossier, en production comme en essai', () => {
    const maintenant = new Date('2026-12-18T10:00:00Z')
    expect(signerEnvoiAdmin('realisations', espaceAdmin({}), maintenant).dossier).toBe('essai/betapro/realisations')
    expect(signerEnvoiAdmin('realisations', espaceAdmin({ ESPACE_ADMIN: 'production' }), maintenant).dossier).toBe(
      'betapro/realisations',
    )
  })

  it("reprend les formats des devis", async () => {
    const { FORMATS } = await import('../photos/devis')
    expect(signerEnvoiAdmin('site', espaceAdmin({}), new Date()).formats).toBe(FORMATS)
  })

  it("refuse quand Cloudinary n'est pas configuré", () => {
    vi.stubEnv('CLOUDINARY_API_SECRET', '')
    expect(() => signerEnvoiAdmin('site', espaceAdmin({}), new Date())).toThrow("Cloudinary n'est pas configuré")
  })
})
