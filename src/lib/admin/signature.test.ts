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
        { allowed_formats: s.formats, folder: s.dossier, timestamp: s.timestamp, type: 'upload' },
        'secret-de-test',
      ),
    )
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
