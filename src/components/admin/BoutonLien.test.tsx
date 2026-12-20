// @vitest-environment jsdom
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BoutonLien, type ResultatLien } from './BoutonLien'

afterEach(() => {
  window.history.replaceState(null, '', '/')
})

describe('BoutonLien', () => {
  it("envoie le jeton du lien dans un champ caché et le retire de l'adresse", async () => {
    window.history.replaceState(null, '', '/admin/lien#abc')
    const user = userEvent.setup()
    const action = vi.fn<(p: ResultatLien | null, fd: FormData) => Promise<ResultatLien>>(async () => ({
      etat: 'expire',
    }))
    render(<BoutonLien action={action} />)
    await waitFor(() => expect(window.location.hash).toBe(''))
    await user.click(screen.getByRole('button', { name: 'Me connecter' }))
    expect(action.mock.calls[0][1].get('jeton')).toBe('abc')
  })

  it('désactive le bouton pendant l’envoi pour éviter un double clic', async () => {
    window.history.replaceState(null, '', '/admin/lien#abc')
    const user = userEvent.setup()
    let finir!: (r: ResultatLien) => void
    const action = vi.fn<(p: ResultatLien | null, fd: FormData) => Promise<ResultatLien>>(
      () => new Promise((r) => (finir = r)),
    )
    render(<BoutonLien action={action} />)
    await user.click(await screen.findByRole('button', { name: 'Me connecter' }))
    await waitFor(() => expect(screen.getByRole('button')).toBeDisabled())
    expect(action).toHaveBeenCalledTimes(1)
    /* On termine l'envoi : une action en attente bloquerait les tests suivants. */
    await act(async () => finir({ etat: 'expire' }))
  })

  it('dit que le lien a expiré et propose d’en demander un nouveau', async () => {
    window.history.replaceState(null, '', '/admin/lien#abc')
    const user = userEvent.setup()
    const action = vi.fn<(p: ResultatLien | null, fd: FormData) => Promise<ResultatLien>>(async () => ({
      etat: 'expire',
    }))
    render(<BoutonLien action={action} />)
    await user.click(await screen.findByRole('button', { name: 'Me connecter' }))
    expect(await screen.findByText('Ce lien a expiré ou a déjà servi. Demandez-en un nouveau.')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Demander un nouveau lien' })).toHaveAttribute('href', '/admin/connexion')
  })

  it('garde le jeton en mode strict de React, qui lance la lecture deux fois en développement', async () => {
    window.history.replaceState(null, '', '/admin/lien#abc')
    const user = userEvent.setup()
    const action = vi.fn<(p: ResultatLien | null, fd: FormData) => Promise<ResultatLien>>(async () => ({
      etat: 'expire',
    }))
    render(
      <StrictMode>
        <BoutonLien action={action} />
      </StrictMode>,
    )
    await user.click(await screen.findByRole('button', { name: 'Me connecter' }))
    expect(action.mock.calls[0][1].get('jeton')).toBe('abc')
  })

  it("montre directement « lien expiré » quand l'adresse n'a pas de jeton", async () => {
    render(<BoutonLien action={vi.fn()} />)
    expect(await screen.findByText('Ce lien a expiré ou a déjà servi. Demandez-en un nouveau.')).toBeVisible()
  })
})
