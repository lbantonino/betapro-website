import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createDedupeFetch } from 'next/dist/server/lib/dedupe-fetch'
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { depotDemandes } from './demandes/depot'
import type { DemandeRappel } from './demandes/types'
import { stockageBlobs, stockageFichiers, stockageMemoire, surNetlify, type StockageJson } from './stockage'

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

  it('écrit une clé seulement si elle n’existe pas : à plusieurs au même instant, un seul gagne', async () => {
    const s = creer()
    const essais = await Promise.all([1, 2, 3, 4].map((n) => s.ecrireSiAbsent('jetons/x', n)))
    expect(essais.filter(Boolean)).toHaveLength(1)
    expect(await s.lire('jetons/x')).toBe(essais.indexOf(true) + 1)
    expect(await s.ecrireSiAbsent('jetons/x', 9)).toBe(false)
    expect(await s.lire('jetons/x')).toBe(essais.indexOf(true) + 1)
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

  it('signale un dossier illisible au lieu de répondre « aucune demande »', async () => {
    const pasUnDossier = join(dossier, 'fichier-a-la-place')
    writeFileSync(pasUnDossier, 'x')
    await expect(stockageFichiers(pasUnDossier).lister('demandes/')).rejects.toThrow()
  })

  it('répond « aucune clé » quand le dossier n’existe pas encore', async () => {
    expect(await stockageFichiers(join(dossier, 'jamais-cree')).lister('demandes/')).toEqual([])
  })
})

/* Le vrai fetch de Next, celui du site en ligne : il garde une copie de chaque
   réponse lue. @netlify/blobs attend que la réponse d'une clé absente soit
   jetée, ce qui n'arrive jamais tant que la copie existe. */
describe('stockageBlobs, avec le fetch de Next', () => {
  const contenu = new Map<string, string>()
  const reseau = async (url: string | URL | Request, options?: RequestInit) => {
    const cle = new URL(String(url)).pathname
    if (options?.method === 'put') {
      if (new Headers(options.headers).get('if-none-match') === '*' && contenu.has(cle)) return new Response(null, { status: 412 })
      contenu.set(cle, String(options.body))
      return new Response('ok')
    }
    const valeur = contenu.get(cle)
    return valeur === undefined ? new Response('not found', { status: 404 }) : new Response(valeur)
  }
  const sansBloquer = <T>(operation: Promise<T>) =>
    Promise.race([operation, new Promise((r) => setTimeout(() => r('bloqué'), 500))])

  beforeEach(() => {
    contenu.clear()
    const contexte = {
      edgeURL: 'https://stockage.test',
      uncachedEdgeURL: 'https://stockage.test',
      siteID: 'site',
      token: 'jeton',
    }
    vi.stubEnv('NETLIFY_BLOBS_CONTEXT', Buffer.from(JSON.stringify(contexte)).toString('base64'))
    vi.stubGlobal('fetch', createDedupeFetch(reseau))
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('répond null pour une clé absente, sans rester bloqué', async () => {
    expect(await sansBloquer(stockageBlobs('admin').lire('sessions/absente'))).toBeNull()
  })

  it('écrit puis relit une valeur', async () => {
    const s = stockageBlobs('limites')
    await sansBloquer(s.ecrire('limites/a', 1))
    expect(await sansBloquer(s.lire('limites/a'))).toBe(1)
    await sansBloquer(s.ecrire('limites/a', 2))
    expect(await sansBloquer(s.lire('limites/a'))).toBe(2)
  })

  it('laisse à Netlify le soin de refuser une clé qui existe déjà', async () => {
    const s = stockageBlobs('limites')
    expect(await sansBloquer(s.ecrireSiAbsent('limites/b', 1))).toBe(true)
    expect(await sansBloquer(s.ecrireSiAbsent('limites/b', 2))).toBe(false)
    expect(await sansBloquer(s.lire('limites/b'))).toBe(1)
  })
})

describe('surNetlify', () => {
  it('reconnaît Netlify par le contexte Blobs global, sans variable d’environnement', () => {
    expect(surNetlify({}, { netlifyBlobsContext: 'eyJ9' })).toBe(true)
  })

  it('reconnaît Netlify par ses variables d’environnement', () => {
    expect(surNetlify({ NETLIFY_BLOBS_CONTEXT: 'eyJ9' }, {})).toBe(true)
    expect(surNetlify({ NETLIFY: 'true' }, {})).toBe(true)
    expect(surNetlify({ SITE_ID: 'abc' }, {})).toBe(true)
  })

  it('reste en local sans aucun de ces signes', () => {
    expect(surNetlify({}, {})).toBe(false)
  })
})
