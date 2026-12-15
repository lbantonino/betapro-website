import { describe, expect, it } from 'vitest'
import { LANGUES } from '@/lib/i18n'
import { ENTREPRISE, lienItineraire, lienTelephone, lienWhatsApp } from './entreprise'
import { IMAGES } from './images'
import { METIERS, METIERS_TUILES, metierParId } from './metiers'
import { TEXTES } from './textes'

/* Parcourt un objet et renvoie le chemin de chaque chaîne vide, et de
   chaque liste vide, pour repérer un texte oublié dans une langue. */
function textesVides(valeur: unknown, chemin = ''): string[] {
  if (typeof valeur === 'string') return valeur.trim() === '' ? [chemin] : []
  if (Array.isArray(valeur)) {
    if (valeur.length === 0) return [chemin]
    return valeur.flatMap((v, i) => textesVides(v, `${chemin}[${i}]`))
  }
  if (valeur && typeof valeur === 'object') {
    return Object.entries(valeur).flatMap(([cle, v]) => textesVides(v, chemin ? `${chemin}.${cle}` : cle))
  }
  return []
}

describe('métiers', () => {
  it('sont les 8 métiers, dans cet ordre', () => {
    expect(METIERS.map((m) => m.id)).toEqual([
      'gros-oeuvre',
      'toiture',
      'carrelage',
      'plomberie-chauffage',
      'electricite',
      'plafonnage-peinture-isolation',
      'construction-neuve',
      'renovation-complete',
    ])
  })

  it('ont une adresse unique dans chaque langue', () => {
    for (const l of LANGUES) expect(new Set(METIERS.map((m) => m.slug[l])).size).toBe(8)
  })

  it("laissent la rénovation complète hors des tuiles de l'accueil", () => {
    expect(METIERS_TUILES).toHaveLength(7)
    expect(METIERS_TUILES).not.toContain('renovation-complete')
  })

  it('ont 4 à 6 points compris et 3 questions dans chaque langue', () => {
    for (const m of METIERS) {
      for (const l of LANGUES) {
        expect(m.compris[l].length).toBeGreaterThanOrEqual(4)
        expect(m.compris[l].length).toBeLessThanOrEqual(6)
        expect(m.faq[l]).toHaveLength(3)
      }
    }
  })

  it('ont une image connue', () => {
    for (const m of METIERS) expect(IMAGES[m.image]).toBeDefined()
  })

  it('se retrouvent par leur id', () => {
    expect(metierParId('toiture').nom.nl).toBe('Dakwerken')
  })
})

describe('textes', () => {
  it("n'ont aucun texte vide", () => {
    expect(textesVides(TEXTES)).toEqual([])
    expect(textesVides(METIERS)).toEqual([])
    expect(textesVides(IMAGES)).toEqual([])
  })
})

describe('entreprise', () => {
  it('porte les données connues', () => {
    expect(ENTREPRISE.bce).toBe('BE0734.976.621')
    expect(ENTREPRISE.commune).toBe('Dilbeek')
  })

  it("ne donne aucun lien tant que le numéro et l'adresse sont inconnus", () => {
    expect(lienTelephone()).toBeNull()
    expect(lienItineraire()).toBeNull()
    expect(lienWhatsApp()).toBeNull()
  })
})
