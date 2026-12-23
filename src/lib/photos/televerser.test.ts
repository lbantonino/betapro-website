import { describe, expect, it, vi } from 'vitest'
import { televerserPhoto } from './televerser'
import type { SignatureEnvoi } from './types'

const sig: SignatureEnvoi = {
  cloudName: 'demo',
  apiKey: '123',
  timestamp: 1700000000,
  signature: 'abc',
  dossier: 'betapro/demandes/x',
  type: 'authenticated',
  formats: 'jpg,jpeg,png',
  transformation: 'c_limit,fl_force_strip',
}
const f = new File(['x'], 'a.jpg', { type: 'image/jpeg' })

describe('televerserPhoto', () => {
  it('envoie le fichier signé à Cloudinary et renvoie son identifiant', async () => {
    const fetcher = vi.fn<typeof fetch>(async () => Response.json({ public_id: 'betapro/demandes/x/a' }))
    expect(await televerserPhoto(f, sig, fetcher)).toBe('betapro/demandes/x/a')
    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('https://api.cloudinary.com/v1_1/demo/image/upload')
    const corps = init!.body as FormData
    expect(corps.get('file')).toBeInstanceOf(File)
    expect(Object.fromEntries([...corps.entries()].filter(([k]) => k !== 'file'))).toEqual({
      api_key: '123',
      timestamp: '1700000000',
      signature: 'abc',
      folder: 'betapro/demandes/x',
      type: 'authenticated',
      allowed_formats: 'jpg,jpeg,png',
      transformation: 'c_limit,fl_force_strip',
    })
  })

  it('envoie le nom imposé par la signature, sans jamais remplacer une photo', async () => {
    const fetcher = vi.fn<typeof fetch>(async () => Response.json({ public_id: 'betapro/demandes/x/photo-1' }))
    await televerserPhoto(f, { ...sig, publicId: 'photo-1' }, fetcher)
    const corps = fetcher.mock.calls[0][1]!.body as FormData
    expect(corps.get('public_id')).toBe('photo-1')
    expect(corps.get('overwrite')).toBe('false')
  })

  it('échoue quand Cloudinary refuse ou renvoie une photo hors du dossier', async () => {
    await expect(televerserPhoto(f, sig, async () => new Response('', { status: 400 }))).rejects.toThrow()
    await expect(
      televerserPhoto(f, sig, async () => Response.json({ public_id: 'betapro/site/autre' })),
    ).rejects.toThrow()
  })
})
