import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/* unstable_cache demande le contexte de Next : on le remplace par un simple passe-plat. */
vi.mock('next/cache', () => ({ unstable_cache: <T,>(f: T) => f }))

import { espaceAdmin } from '../admin/espace'
import { cloudinary } from './cloudinary'
import { chercherRealisations } from './lister'

const ctx = { titre_fr: 'A', titre_nl: 'B', legende_fr: '', legende_nl: '', metier: 'carrelage', publiee: '1', ordre: '1' }
const ressource = (id: string) => ({
  public_id: id,
  width: 1600,
  height: 1200,
  created_at: '2026-12-01T10:00:00Z',
  tags: ['essai-realisation'],
  context: { custom: ctx },
})

/* Les types du SDK exigent toute la fiche d'une ressource : on ne fournit que l'utile. */
const reponse = (resources: unknown[], suite?: string) => ({ resources, next_cursor: suite }) as never

beforeEach(() => {
  vi.stubEnv('CLOUDINARY_CLOUD_NAME', 'demo')
  vi.stubEnv('CLOUDINARY_API_KEY', 'cle')
  vi.stubEnv('CLOUDINARY_API_SECRET', 'secret')
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('chercherRealisations', () => {
  it("lit par étiquette (API d'administration, à jour tout de suite), page après page, jamais par la recherche", async () => {
    const parEtiquette = vi
      .spyOn(cloudinary.api, 'resources_by_tag')
      .mockResolvedValueOnce(reponse([ressource('essai/betapro/realisations/a')], 'suite'))
      .mockResolvedValueOnce(reponse([ressource('essai/betapro/realisations/b')]))
    const recherche = vi.spyOn(cloudinary.search, 'expression')

    const photos = await chercherRealisations(espaceAdmin({}))

    expect(photos.map((x) => x.publicId)).toEqual(['essai/betapro/realisations/a', 'essai/betapro/realisations/b'])
    expect(parEtiquette).toHaveBeenCalledTimes(2)
    expect(parEtiquette).toHaveBeenNthCalledWith(
      1,
      'essai-realisation',
      expect.objectContaining({ context: true, tags: true, max_results: 500 }),
    )
    expect(parEtiquette).toHaveBeenNthCalledWith(2, 'essai-realisation', expect.objectContaining({ next_cursor: 'suite' }))
    expect(recherche).not.toHaveBeenCalled()
  })

  it("lit l'étiquette de la production quand l'espace est la production", async () => {
    const parEtiquette = vi.spyOn(cloudinary.api, 'resources_by_tag').mockResolvedValue(reponse([]))
    await chercherRealisations(espaceAdmin({ ESPACE_ADMIN: 'production' }))
    expect(parEtiquette).toHaveBeenCalledWith('realisation', expect.anything())
  })

  it("rend une liste vide quand Cloudinary n'est pas configuré", async () => {
    vi.unstubAllEnvs()
    vi.stubEnv('CLOUDINARY_CLOUD_NAME', '')
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const parEtiquette = vi.spyOn(cloudinary.api, 'resources_by_tag')
    expect(await chercherRealisations(espaceAdmin({}))).toEqual([])
    expect(parEtiquette).not.toHaveBeenCalled()
  })
})

describe('contexte Cloudinary', () => {
  it('le SDK protège les séparateurs : on lui passe toujours un objet', () => {
    expect((cloudinary.utils as unknown as { encode_context(o: Record<string, string>): string }).encode_context({ titre_fr: 'Salle de bain | étage = 1' })).toBe(
      'titre_fr=Salle de bain \\| étage \\= 1',
    )
  })
})
