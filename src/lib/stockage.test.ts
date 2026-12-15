import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { depotDemandes } from './demandes/depot'
import type { DemandeRappel } from './demandes/types'
import { stockageFichiers, stockageMemoire, type StockageJson } from './stockage'

const dossier = mkdtempSync(join(tmpdir(), 'betapro-stockage-'))
afterAll(() => rmSync(dossier, { recursive: true, force: true }))

const rappel: DemandeRappel = {
  type: 'rappel',
  id: '3f9c2b1e-8a7d-4c6b-9e5f-1a2b3c4d5e6f',
  recueLe: '2026-12-21T09:00:00.000Z',
  langue: 'fr',
  nom: 'Jean',
  telephone: '+32470123456',
  statut: 'nouvelle',
  jour: '2026-12-22',
  moment: 'soir',
}

const stockages: [string, () => StockageJson][] = [
  ['mémoire', () => stockageMemoire()],
  ['fichiers', () => stockageFichiers(join(dossier, String(Math.random())))],
]

describe.each(stockages)('stockage %s', (_, creer) => {
  it('écrit, lit, liste et supprime des valeurs JSON', async () => {
    const s = creer()
    await s.ecrire('demandes/a', { x: 1 })
    expect(await s.lire('demandes/a')).toEqual({ x: 1 })
    expect(await s.lire('demandes/absent')).toBeNull()
    await s.ecrire('limites/b', 1)
    expect(await s.lister('demandes/')).toEqual(['demandes/a'])
    await s.supprimer('demandes/a')
    expect(await s.lister('demandes/')).toEqual([])
    await s.supprimer('demandes/absent')
  })

  it('range les demandes dans un dépôt', async () => {
    const depot = depotDemandes(creer())
    await depot.enregistrer(rappel)
    expect(await depot.lire(rappel.id)).toEqual(rappel)
    expect(await depot.lister()).toHaveLength(1)
    await depot.supprimer(rappel.id)
    expect(await depot.lire(rappel.id)).toBeNull()
  })
})

describe('stockageFichiers', () => {
  it('refuse une clé qui sortirait de son dossier', async () => {
    const s = stockageFichiers(join(dossier, 'clefs'))
    await expect(s.ecrire('../dehors', 1)).rejects.toThrow()
  })
})
