// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { describe, expect, it } from 'vitest'
import Introuvable from './not-found'

describe('Introuvable (admin)', () => {
  it('dit en français que la page n’existe pas et ramène au menu de l’admin', () => {
    render(<Introuvable />)
    expect(screen.getByRole('heading', { level: 1, name: "Cette page n'existe pas." })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Retour au menu' })).toHaveAttribute('href', '/admin')
    expect(screen.getByText('Accès réservé à BetaPro')).toBeInTheDocument()
  })
})
