// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { generateStaticParams as paramsFr } from '@/app/(fr)/fr/services/[metier]/page'
import { generateStaticParams as paramsNl } from '@/app/(nl)/nl/diensten/[metier]/page'
import { metierDepuisSlug, metierParId } from '@/content/metiers'
import { p } from '@/lib/photos/essai'
import { VueMetier } from './VueMetier'
import { VueServices } from './VueServices'

beforeEach(() => vi.stubEnv('CLOUDINARY_CLOUD_NAME', 'demo'))

describe('metierDepuisSlug', () => {
  it('retrouve le métier par son adresse dans la bonne langue', () => {
    expect(metierDepuisSlug('dakwerken', 'nl')).toBe('toiture')
    expect(metierDepuisSlug('dakwerken', 'fr')).toBeNull()
    expect(metierDepuisSlug('toiture', 'fr')).toBe('toiture')
  })
})

describe('VueMetier', () => {
  it('explique le métier, montre ce qui est compris, ses photos et le rappel, sans questions fréquentes', () => {
    render(
      <VueMetier
        langue="fr"
        metier="toiture"
        photos={[
          p({ metier: 'toiture', titre: { fr: 'Toit refait', nl: 'Dak' } }),
          p({ metier: 'toiture' }),
          p({ metier: 'toiture' }),
          p({ metier: 'carrelage' }),
        ]}
      />,
    )
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Toiture')
    expect(screen.getByText('Toit refait')).toBeVisible()
    expect(screen.getAllByRole('figure')).toHaveLength(3)
    expect(screen.getByText(metierParId('toiture').description.fr)).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Ce qui est compris' })).toBeVisible()
    expect(document.querySelectorAll('details')).toHaveLength(0)
    expect(screen.queryByRole('heading', { name: 'Questions fréquentes' })).toBeNull()
    expect(screen.getByRole('heading', { name: 'Être rappelé' })).toBeVisible()
  })

  it('cache la section des chantiers sous 3 photos du métier', () => {
    render(<VueMetier langue="fr" metier="toiture" photos={[p({ metier: 'toiture' }), p({ metier: 'toiture' })]} />)
    expect(screen.queryByRole('heading', { name: 'Nos chantiers' })).toBeNull()
    expect(screen.queryAllByRole('figure')).toHaveLength(0)
  })

  it("n'a pas de section photos quand le métier n'en a aucune", () => {
    render(<VueMetier langue="nl" metier="toiture" photos={[p({ metier: 'carrelage' })]} />)
    expect(screen.queryAllByRole('figure')).toHaveLength(0)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Dakwerken')
  })
})

describe('VueServices', () => {
  it('mène aux 8 pages métiers', () => {
    render(<VueServices langue="nl" photos={[]} />)
    const liens = screen.getAllByTestId('ligne-metier')
    expect(liens).toHaveLength(8)
    expect(liens[1]).toHaveAttribute('href', '/nl/diensten/dakwerken')
  })
})

describe('pages métiers', () => {
  it('sont générées pour les 8 métiers dans chaque langue', async () => {
    expect(await paramsFr()).toHaveLength(8)
    expect(await paramsNl()).toContainEqual({ metier: 'totaalrenovatie' })
  })
})
