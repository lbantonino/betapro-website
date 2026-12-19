import { describe, expect, it } from 'vitest'
import { decisionNl } from './retraduction'

describe('decisionNl', () => {
  it('retraduit quand le français change et que le néerlandais est intact', () => {
    expect(decisionNl({ frAvant: 'Cuisine', frApres: 'Cuisine ouverte', nlAvant: 'Keuken', nlSaisi: 'Keuken' })).toBe('retraduire')
  })
  it('garde le néerlandais quand les deux changent', () => {
    expect(decisionNl({ frAvant: 'Cuisine', frApres: 'Cuisine ouverte', nlAvant: 'Keuken', nlSaisi: 'Open keuken' })).toBe('garder')
  })
  it('garde quand le français est intact', () => {
    expect(decisionNl({ frAvant: 'Cuisine', frApres: 'Cuisine', nlAvant: 'Keuken', nlSaisi: 'Keuken' })).toBe('garder')
    expect(decisionNl({ frAvant: 'Cuisine', frApres: 'Cuisine', nlAvant: 'Keuken', nlSaisi: 'Open keuken' })).toBe('garder')
  })
})
