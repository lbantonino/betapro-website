// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { getRedirectError } from 'next/dist/client/components/redirect'
import { RedirectType } from 'next/navigation'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PiedAccueil } from './ActionsAccueil'

vi.mock('next/navigation', async (original) => ({
  ...(await original<typeof import('next/navigation')>()),
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}))

let erreurs: unknown[]
const ecouter = (e: ErrorEvent) => {
  erreurs.push(e.error)
  e.preventDefault()
}
beforeEach(() => {
  erreurs = []
  window.addEventListener('error', ecouter)
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
})
afterEach(() => {
  window.removeEventListener('error', ecouter)
  vi.mocked(console.error).mockRestore()
})

const actions = (couperTout: () => Promise<{ etat: 'session_expiree' | 'erreur_technique' }>) => ({
  deconnecter: vi.fn(async () => undefined),
  couperTout,
  rouvrir: vi.fn(),
})

describe('PiedAccueil', () => {
  it('ne prend pas la redirection de Next pour une panne', async () => {
    const user = userEvent.setup()
    const redirection = getRedirectError('/admin/connexion', RedirectType.push)
    render(
      <PiedAccueil
        role="developpeur"
        prenomClient="Salvatore"
        actions={actions(async () => {
          throw redirection
        })}
      />,
    )
    await user.click(screen.getByRole('button', { name: /déconnecter tous/i }))
    await waitFor(() => expect(erreurs).toContain(redirection))
    expect(screen.queryByRole('alert')).toBeNull()
    expect(console.error).not.toHaveBeenCalledWith("L'action a échoué.", expect.anything())
  })

  it('affiche une erreur quand le réseau plante', async () => {
    const user = userEvent.setup()
    render(
      <PiedAccueil
        role="developpeur"
        prenomClient="Salvatore"
        actions={actions(async () => {
          throw new TypeError('Failed to fetch')
        })}
      />,
    )
    await user.click(screen.getByRole('button', { name: /déconnecter tous/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Un problème est survenu')
  })
})
