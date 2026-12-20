// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import ErreurAdmin from './error'

describe('ErreurAdmin', () => {
  it('dit le problème en français sans montrer l’erreur, et réessaie au clic', async () => {
    const retry = vi.fn()
    render(<ErreurAdmin error={new Error('secret interne')} retry={retry} />)
    expect(screen.getByText("Un problème technique empêche d'afficher cette page.")).toBeInTheDocument()
    expect(screen.queryByText(/secret interne/)).toBeNull()
    expect(screen.getByRole('link', { name: "Retour à l'accueil" })).toHaveAttribute('href', '/admin')
    expect(screen.getByRole('link', { name: 'Se reconnecter' })).toHaveAttribute('href', '/admin/connexion')
    await userEvent.setup().click(screen.getByRole('button', { name: 'Réessayer' }))
    expect(retry).toHaveBeenCalledTimes(1)
  })
})
