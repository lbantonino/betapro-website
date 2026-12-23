import { describe, expect, it } from 'vitest'
import { casesMosaique, type Case } from './mosaique'

/* Pose les cases comme le fait la grille du navigateur (« dense » : chaque
   case prend la première place libre) et rend les lignes obtenues. */
function poser(cases: Case[], ecran: 'ordinateur' | 'telephone' = 'ordinateur'): (number | null)[][] {
  const nb = ecran === 'ordinateur' ? 4 : 2
  const grille: (number | null)[][] = []
  const ligne = (y: number) => (grille[y] ??= Array<number | null>(nb).fill(null))
  cases.forEach((c, i) => {
    const colonnes = ecran === 'ordinateur' ? c.colonnes : c.colonnesTelephone
    const places = (x: number, y: number) =>
      Array.from({ length: colonnes * c.lignes }, (_, k) => [x + (k % colonnes), y + Math.floor(k / colonnes)])
    for (let n = 0; ; n++) {
      const [x, y] = [n % nb, Math.floor(n / nb)]
      if (x + colonnes > nb || places(x, y).some(([px, py]) => ligne(py)[px] !== null)) continue
      for (const [px, py] of places(x, y)) ligne(py)[px] = i
      break
    }
  })
  return grille
}

describe('casesMosaique', () => {
  it('ne laisse jamais de trou, quel que soit le nombre de photos', () => {
    for (let n = 1; n <= 60; n++) {
      const cases = casesMosaique(n)
      expect(cases).toHaveLength(n)
      expect(poser(cases).flat(), `${n} photos, ordinateur`).not.toContain(null)
      expect(poser(cases, 'telephone').flat(), `${n} photos, téléphone`).not.toContain(null)
    }
  })

  it('commence comme l’accueil : une grande photo à gauche, quatre petites à droite', () => {
    expect(poser(casesMosaique(5))).toEqual([
      [0, 0, 1, 2],
      [0, 0, 3, 4],
    ])
  })

  it('change de composition d’un groupe à l’autre', () => {
    const grille = poser(casesMosaique(15))
    const groupes = [0, 2, 4].map((y) => JSON.stringify(grille.slice(y, y + 2).map((l) => l.map((i) => i! % 5))))
    expect(new Set(groupes).size).toBe(3)
  })

  it('sans photo, aucune case', () => {
    expect(casesMosaique(0)).toEqual([])
  })
})
