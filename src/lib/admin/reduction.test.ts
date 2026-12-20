import { describe, expect, it } from 'vitest'
import { dimensionsReduites, LIMITE_OCTETS, planEnvoi, reduirePhoto } from './reduction'

describe('dimensionsReduites', () => {
  it('ramène le grand côté à 3000 px en gardant les proportions', () => {
    expect(dimensionsReduites(4032, 3024)).toEqual({ largeur: 3000, hauteur: 2250 })
    expect(dimensionsReduites(3024, 4032)).toEqual({ largeur: 2250, hauteur: 3000 })
  })
  it("n'agrandit jamais une petite photo", () => {
    expect(dimensionsReduites(1200, 900)).toEqual({ largeur: 1200, hauteur: 900 })
  })
})

describe('planEnvoi', () => {
  it('envoie la version réduite quand elle passe sous la limite', () => {
    expect(planEnvoi({ taille: 14e6, decodable: true, tailleReduite: 3e6 })).toBe('reduite')
  })
  it('refuse quand même réduite, la photo est trop lourde', () => {
    expect(planEnvoi({ taille: 14e6, decodable: true, tailleReduite: 11e6 })).toBe('trop_lourde')
  })
  it("envoie telle quelle une photo illisible de 10 Mo ou moins (point de vigilance 4)", () => {
    expect(planEnvoi({ taille: 8e6, decodable: false })).toBe('originale')
    expect(planEnvoi({ taille: LIMITE_OCTETS, decodable: false })).toBe('originale')
  })
  it('refuse une photo illisible de plus de 10 Mo', () => {
    expect(planEnvoi({ taille: 12e6, decodable: false })).toBe('trop_lourde')
  })
})

/* jsdom n'a pas createImageBitmap : c'est le cas d'un navigateur qui ne sait
   pas lire la photo (HEIC sur Android, fichier abîmé). */
describe('reduirePhoto sans décodage possible', () => {
  it('envoie le fichier tel quel quand il fait 10 Mo ou moins', async () => {
    const fichier = new File(['abc'], 'photo.heic', { type: 'image/heic' })
    const r = await reduirePhoto(fichier)
    expect(r).toEqual({ etat: 'pret', envoi: fichier, largeurOrigine: null })
    expect(r.etat === 'pret' && r.envoi).toBe(fichier)
  })
  it('refuse proprement un fichier de plus de 10 Mo', async () => {
    const fichier = new File(['abc'], 'photo.heic', { type: 'image/heic' })
    Object.defineProperty(fichier, 'size', { value: LIMITE_OCTETS + 1 })
    expect(await reduirePhoto(fichier)).toEqual({ etat: 'trop_lourde' })
  })
})
