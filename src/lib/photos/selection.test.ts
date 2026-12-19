import { afterEach, describe, expect, it, vi } from 'vitest'
import { p } from './essai'
import {
  depuisRessource,
  galerieVisible,
  photoDuMetier,
  photosDemoAffichees,
  photosVisibles,
  trierPhotos,
} from './selection'

afterEach(() => vi.unstubAllEnvs())

const ctx = {
  titre_fr: 'Salle de bain',
  titre_nl: 'Badkamer',
  legende_fr: 'Une salle de bain',
  legende_nl: 'Een badkamer',
  metier: 'carrelage',
  publiee: '1',
  ordre: '3',
}
const ressource = {
  public_id: 'betapro/realisations/sdb',
  width: 1600,
  height: 1200,
  created_at: '2026-12-01T10:00:00Z',
  tags: ['realisation', 'demo'],
  context: { custom: ctx },
}

describe('depuisRessource', () => {
  it('lit une photo de Cloudinary', () => {
    expect(depuisRessource(ressource)).toEqual({
      publicId: 'betapro/realisations/sdb',
      largeur: 1600,
      hauteur: 1200,
      titre: { fr: 'Salle de bain', nl: 'Badkamer' },
      legende: { fr: 'Une salle de bain', nl: 'Een badkamer' },
      metier: 'carrelage',
      publiee: true,
      ordre: 3,
      demo: true,
      creeeLe: '2026-12-01T10:00:00Z',
      corbeilleLe: null,
      nlAVerifier: false,
    })
  })

  it('lit la corbeille et la traduction à vérifier', () => {
    const photo = depuisRessource({
      ...ressource,
      context: { custom: { ...ctx, corbeille: '2026-12-18T10:00:00Z', nl_a_verifier: '1' } },
    })
    expect(photo?.corbeilleLe).toBe('2026-12-18T10:00:00Z')
    expect(photo?.nlAVerifier).toBe(true)
    expect(depuisRessource({ ...ressource, context: { custom: { ...ctx, corbeille: '' } } })?.corbeilleLe).toBeNull()
  })

  it('lit aussi le contexte à plat, comme le renvoie la recherche', () => {
    expect(depuisRessource({ ...ressource, context: ctx })?.titre.nl).toBe('Badkamer')
  })

  it('écarte une photo au métier inconnu ou sans titre', () => {
    expect(depuisRessource({ ...ressource, context: { custom: { ...ctx, metier: 'piscine' } } })).toBeNull()
    expect(depuisRessource({ ...ressource, context: { custom: { ...ctx, titre_nl: '' } } })).toBeNull()
    expect(depuisRessource({ ...ressource, context: undefined })).toBeNull()
  })
})

describe('trierPhotos', () => {
  it("suit l'ordre choisi, puis les plus récentes d'abord", () => {
    expect(
      trierPhotos([
        p({ ordre: 2, creeeLe: '2026-03-01' }),
        p({ ordre: 1, creeeLe: '2026-01-01' }),
        p({ ordre: 1, creeeLe: '2026-02-01' }),
      ]).map((x) => x.creeeLe),
    ).toEqual(['2026-02-01', '2026-01-01', '2026-03-01'])
  })
})

describe('photosVisibles', () => {
  it('garde les photos publiées, avec ou sans les démos', () => {
    const photos = [p({ demo: true }), p({ publiee: false }), p({})]
    expect(photosVisibles(photos, { demoVisibles: false })).toHaveLength(1)
    expect(photosVisibles(photos, { demoVisibles: true })).toHaveLength(2)
  })

  it('écarte les photos à la corbeille', () => {
    const photos = [p({ corbeilleLe: '2026-12-18T10:00:00Z' }), p({})]
    expect(photosVisibles(photos, { demoVisibles: true })).toHaveLength(1)
  })
})

describe('galerieVisible', () => {
  it('attend au moins 4 photos', () => {
    expect(galerieVisible([p({}), p({}), p({})])).toBe(false)
    expect(galerieVisible([p({}), p({}), p({}), p({})])).toBe(true)
  })
})

describe('photoDuMetier', () => {
  it('prend la première vraie photo du métier', () => {
    expect(
      photoDuMetier([p({ metier: 'toiture', demo: true }), p({ metier: 'toiture', publicId: 'vraie' })], 'toiture')!
        .publicId,
    ).toBe('vraie')
    expect(photoDuMetier([p({ metier: 'toiture', demo: true })], 'toiture')).toBeNull()
    expect(photoDuMetier([p({ metier: 'carrelage' })], 'toiture')).toBeNull()
  })
})

describe('photosDemoAffichees', () => {
  it('montre les démos sauf si on les masque', () => {
    expect(photosDemoAffichees()).toBe(true)
    vi.stubEnv('PHOTOS_DEMO', 'masquees')
    expect(photosDemoAffichees()).toBe(false)
  })
})
