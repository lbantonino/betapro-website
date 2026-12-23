// @vitest-environment jsdom
import { IMAGES } from '@/content/images'
import { render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { VueServices } from './VueServices'

beforeEach(() => vi.stubEnv('CLOUDINARY_CLOUD_NAME', 'demo'))

describe('VueServices', () => {
  it('montre les 8 métiers puis la carte rouge « Un autre projet ? », sur 3 colonnes', () => {
    render(<VueServices langue="fr" images={IMAGES} />)
    expect(screen.getAllByTestId('ligne-metier')).toHaveLength(8)
    const liste = screen.getAllByRole('listitem')
    const derniere = within(liste[liste.length - 1]).getByRole('link')
    expect(derniere).toHaveAttribute('href', '/fr/contact#devis')
    expect(derniere).toHaveClass('bg-rouge')
    expect(derniere).toHaveTextContent('Un autre projet ?')
    expect(derniere).toHaveTextContent('Décrire mon projet')
    expect(liste[0].parentElement).toHaveClass('lg:grid-cols-3')
  })

  it('étale la carte rouge sur les 2 colonnes de la tablette, moins haute, et la remet à sa place sur ordinateur', () => {
    render(<VueServices langue="fr" images={IMAGES} />)
    const liste = screen.getAllByRole('listitem')
    const derniere = liste[liste.length - 1]
    expect(derniere).toHaveClass('sm:col-span-2', 'lg:col-span-1')
    expect(within(derniere).getByRole('link')).toHaveClass('sm:min-h-[300px]', 'lg:min-h-[540px]')
  })

  it('parle néerlandais sur la page Diensten', () => {
    render(<VueServices langue="nl" images={IMAGES} />)
    expect(screen.getByRole('link', { name: /Een ander project\?/ })).toHaveAttribute('href', '/nl/contact#devis')
    expect(screen.getByText('Mijn project beschrijven')).toBeVisible()
  })
})
