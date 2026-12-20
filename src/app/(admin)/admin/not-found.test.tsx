// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { describe, expect, it } from 'vitest'
import Introuvable from './not-found'

describe('Introuvable (admin)', () => {
  it('dit en français que la page n’existe pas et ramène à l’accueil de l’admin', () => {
    render(<Introuvable />)
    expect(screen.getByRole('heading', { level: 1, name: "Cette page n'existe pas." })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: "Retour à l'accueil" })).toHaveAttribute('href', '/admin')
    expect(screen.getByText('Accès réservé à BetaPro')).toBeInTheDocument()
  })
})
