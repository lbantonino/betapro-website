import { describe, expect, it } from 'vitest'
import { alternatives, chemin } from './routes'

describe('chemin', () => {
  it("donne l'adresse de chaque page dans chaque langue", () => {
    expect(chemin('accueil', 'fr')).toBe('/fr')
    expect(chemin('accueil', 'nl')).toBe('/nl')
    expect(chemin('services', 'nl')).toBe('/nl/diensten')
    expect(chemin('metier', 'fr', 'toiture')).toBe('/fr/services/toiture')
    expect(chemin('metier', 'nl', 'toiture')).toBe('/nl/diensten/dakwerken')
    expect(chemin('realisations', 'nl')).toBe('/nl/realisaties')
    expect(chemin('aPropos', 'nl')).toBe('/nl/over-ons')
    expect(chemin('mentions', 'nl')).toBe('/nl/wettelijke-vermeldingen')
    expect(chemin('confidentialite', 'fr')).toBe('/fr/confidentialite')
  })

  it('refuse une page métier sans métier', () => {
    expect(() => chemin('metier', 'fr')).toThrow()
  })
})

describe('alternatives', () => {
  it('donne la même page dans les deux langues', () => {
    expect(alternatives('contact')).toEqual({ fr: '/fr/contact', nl: '/nl/contact' })
  })
})
