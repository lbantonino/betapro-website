import { describe, expect, it } from 'vitest'
import { decisionNl, nlApresModification } from './retraduction'
import type { Traducteur } from './traduction'
import { stockageMemoire } from '../stockage'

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

describe('nlApresModification', () => {
  const monde = (traducteur: Traducteur | null = { traduire: async (t) => ({ etat: 'ok', textes: t.map((x) => `NL:${x}`) }), usage: async () => null }, epuise = false) => {
    const stockage = stockageMemoire()
    if (epuise) void stockage.ecrire('traduction/etat', { epuise: true, alerte90: false })
    return { traducteur, stockage, expediteur: { envoyer: async () => {} }, emailDeveloppeur: '' }
  }
  const base = { frAvant: 'Cuisine', nlAvant: 'Keuken', aVerifierAvant: false, frApres: 'Cuisine', nlSaisi: 'Keuken' }

  it('français changé, néerlandais intact : retraduit', async () => {
    expect(await nlApresModification({ ...base, frApres: 'Salle de bain' }, monde())).toEqual({ nl: 'NL:Salle de bain', aVerifier: false })
  })
  it('néerlandais corrigé à la main : gardé, plus à vérifier', async () => {
    expect(await nlApresModification({ ...base, frApres: 'Salle', nlSaisi: 'Badkamer', aVerifierAvant: true }, monde())).toEqual({ nl: 'Badkamer', aVerifier: false })
  })
  it('rien ne change : garde le néerlandais et son état', async () => {
    expect(await nlApresModification({ ...base, aVerifierAvant: true }, monde())).toEqual({ nl: 'Keuken', aVerifier: true })
  })
  it('panne : français recopié, à vérifier', async () => {
    const t: Traducteur = { traduire: async () => ({ etat: 'panne' }), usage: async () => null }
    expect(await nlApresModification({ ...base, frApres: 'Salle' }, monde(t))).toEqual({ nl: 'Salle', aVerifier: true })
  })
  it('quota épuisé : néerlandais périmé gardé à vérifier, vide refusé', async () => {
    expect(await nlApresModification({ ...base, frApres: 'Salle' }, monde(undefined, true))).toEqual({ nl: 'Keuken', aVerifier: true })
    expect(await nlApresModification({ ...base, frApres: 'Salle', nlSaisi: '' }, monde(undefined, true))).toBe('nl_manquant')
  })
  it('néerlandais vide : traduit', async () => {
    expect(await nlApresModification({ ...base, nlSaisi: '' }, monde())).toEqual({ nl: 'NL:Cuisine', aVerifier: false })
  })
})
