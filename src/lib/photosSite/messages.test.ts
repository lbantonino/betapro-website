import { describe, expect, it } from 'vitest'
import { messageTropPetite } from './messages'

describe('messageTropPetite', () => {
  it('nomme le haut de la page Réalisations', () => {
    expect(messageTropPetite('realisations')).toBe(
      "Cette photo est trop petite pour le haut de la page Réalisations, elle serait floue. Choisissez une photo d'au moins 1600 px de large.",
    )
  })

  it('garde le texte des pages existantes', () => {
    expect(messageTropPetite('contact')).toContain('le haut de la page Contact')
    expect(messageTropPetite('toiture')).toContain('la page du métier « Toiture »')
  })
})
