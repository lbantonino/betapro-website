import { afterEach, describe, expect, it, vi } from 'vitest'
import { expediteurBrevo, expediteurParDefaut, type Message } from './envoi'

const m: Message = { a: 'salvatore@example.be', sujet: 'Sujet', html: '<p>x</p>', texte: 'x' }

afterEach(() => vi.unstubAllEnvs())

describe('expediteurBrevo', () => {
  it("envoie le message par l'API de Brevo", async () => {
    const appels: [string, Record<string, unknown>, Record<string, string>][] = []
    const fetcher = async (u: string | URL | Request, i?: RequestInit) => {
      appels.push([String(u), JSON.parse(String(i!.body)), i!.headers as Record<string, string>])
      return new Response('{}', { status: 201 })
    }
    await expediteurBrevo('cle', { email: 'site@x.be', nom: 'BetaPro' }, fetcher).envoyer({
      ...m,
      repondreA: 'client@example.be',
    })
    expect(appels[0][0]).toBe('https://api.brevo.com/v3/smtp/email')
    expect(appels[0][1]).toMatchObject({
      sender: { email: 'site@x.be', name: 'BetaPro' },
      to: [{ email: 'salvatore@example.be' }],
      subject: 'Sujet',
      htmlContent: '<p>x</p>',
      textContent: 'x',
      replyTo: { email: 'client@example.be' },
    })
    expect(appels[0][2]['api-key']).toBe('cle')
  })

  it('signale un refus de Brevo', async () => {
    const refus = async () => new Response('', { status: 401 })
    await expect(expediteurBrevo('cle', { email: 'a@b.be', nom: 'B' }, refus).envoyer(m)).rejects.toThrow()
  })
})

describe('expediteurParDefaut', () => {
  it('écrit dans la console sans clé Brevo', async () => {
    vi.stubEnv('BREVO_API_KEY', '')
    const console = vi.spyOn(globalThis.console, 'info').mockImplementation(() => {})
    await expediteurParDefaut().envoyer(m)
    expect(console).toHaveBeenCalled()
    console.mockRestore()
  })

  it('en ligne sans clé Brevo : échoue, sans jamais écrire le message dans les journaux', async () => {
    vi.stubEnv('BREVO_API_KEY', '')
    vi.stubEnv('NETLIFY', 'true')
    const console = vi.spyOn(globalThis.console, 'info').mockImplementation(() => {})
    await expect(expediteurParDefaut().envoyer(m)).rejects.toThrow('BREVO_API_KEY')
    expect(console).not.toHaveBeenCalled()
    console.mockRestore()
  })
})
