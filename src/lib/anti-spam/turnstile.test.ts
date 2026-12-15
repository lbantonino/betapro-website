import { describe, expect, it } from 'vitest'
import { verifierTurnstile } from './turnstile'

describe('verifierTurnstile', () => {
  it('demande son avis à Cloudflare', async () => {
    const appels: [string, RequestInit | undefined][] = []
    const fetcher = async (u: string, i?: RequestInit) => {
      appels.push([u, i])
      return Response.json({ success: true })
    }
    expect(await verifierTurnstile('j', '1.2.3.4', 's', fetcher)).toBe(true)
    expect(appels[0][0]).toBe('https://challenges.cloudflare.com/turnstile/v0/siteverify')
    expect(JSON.parse(String(appels[0][1]!.body))).toEqual({ secret: 's', response: 'j', remoteip: '1.2.3.4' })
  })

  it('refuse un jeton rejeté, vide ou une erreur réseau', async () => {
    expect(await verifierTurnstile('j', null, 's', async () => Response.json({ success: false }))).toBe(false)
    expect(await verifierTurnstile('', null, 's', async () => Response.json({ success: true }))).toBe(false)
    expect(
      await verifierTurnstile('j', null, 's', async () => {
        throw new Error('réseau')
      }),
    ).toBe(false)
  })
})
