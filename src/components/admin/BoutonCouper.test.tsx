// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ResultatCoupure } from '@/app/(admin)/admin/actions-acces'
import { BoutonCouper } from './BoutonCouper'

afterEach(() => {
  window.history.replaceState(null, '', '/')
})

describe('BoutonCouper', () => {
  it('garde le jeton en mode strict de React et le retire de l’adresse', async () => {
    window.history.replaceState(null, '', '/admin/couper#xyz')
    const user = userEvent.setup()
    const action = vi.fn<(p: ResultatCoupure | null, fd: FormData) => Promise<ResultatCoupure>>(async () => ({
      etat: 'coupe',
    }))
    render(
      <StrictMode>
        <BoutonCouper action={action} prenomClient="Salvatore" />
      </StrictMode>,
    )
    await user.click(await screen.findByRole('button', { name: 'Déconnecter tous les appareils' }))
    expect(action.mock.calls[0][1].get('jeton')).toBe('xyz')
    expect(window.location.hash).toBe('')
  })

  it("montre « lien expiré » quand l'adresse n'a pas de jeton", async () => {
    render(<BoutonCouper action={vi.fn()} prenomClient="Salvatore" />)
    expect(await screen.findByText('Ce lien a expiré ou a déjà servi. Demandez-en un nouveau.')).toBeVisible()
  })
})
