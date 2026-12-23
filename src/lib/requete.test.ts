import { afterEach, describe, expect, it, vi } from 'vitest'
import { verifierTurnstile } from './anti-spam/turnstile'
import { secretTurnstile } from './requete'

afterEach(() => vi.unstubAllEnvs())

describe('secretTurnstile', () => {
  it('rend la clé réglée', () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', 'vraie-cle')
    expect(secretTurnstile()).toBe('vraie-cle')
  })

  it('en local sans clé : la clé de test de Cloudflare, qui accepte tout', () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', '')
    expect(secretTurnstile()).toMatch(/^1x0+AA$/)
  })

  it('en ligne sans clé : tout est refusé, au lieu de tout accepter', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', '')
    vi.stubEnv('NETLIFY', 'true')
    const erreurs = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const cloudflare = vi.fn(async () => new Response(JSON.stringify({ success: true })))
    expect(await verifierTurnstile('jeton', null, secretTurnstile(), cloudflare)).toBe(false)
    expect(cloudflare).not.toHaveBeenCalled()
    expect(erreurs).toHaveBeenCalled()
    erreurs.mockRestore()
  })
})
