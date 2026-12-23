import { getRedirectError } from 'next/dist/client/components/redirect'
import { RedirectType } from 'next/navigation'
import { describe, expect, it, vi } from 'vitest'
import { actionAdminSure } from './actionAdmin'

describe('actionAdminSure', () => {
  it('rend erreur_technique quand le réseau plante', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const sure = actionAdminSure<{ etat: 'ok' }>(async () => {
      throw new TypeError('Failed to fetch')
    })
    expect(await sure(null, new FormData())).toEqual({ etat: 'erreur_technique' })
    vi.mocked(console.error).mockRestore()
  })

  it('laisse passer la redirection de Next au lieu de la prendre pour une panne', async () => {
    const erreur = getRedirectError('/admin', RedirectType.push)
    const sure = actionAdminSure<{ etat: 'ok' }>(async () => {
      throw erreur
    })
    await expect(sure(null, new FormData())).rejects.toBe(erreur)
  })
})
