import { afterEach, describe, expect, it, vi } from 'vitest'
import { p } from './essai'
import {
  chantiersAffiches,
  dansListe,
  depuisRessource,
  galerieAffichee,
  galerieVisible,
  photosDemoAffichees,
  photosVisibles,
  pourGalerie,
  pourService,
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
      surRealisations: true,
      surService: true,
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

  it('lit la destination : absente, vide ou « 1 » veut dire oui, seul « 0 » veut dire non', () => {
    const avec = (plus: Record<string, string>) => depuisRessource({ ...ressource, context: { custom: { ...ctx, ...plus } } })
    expect(avec({})).toMatchObject({ surRealisations: true, surService: true })
    expect(avec({ sur_realisations: '0', sur_service: '0' })).toMatchObject({ surRealisations: false, surService: false })
    expect(avec({ sur_realisations: '1', sur_service: '' })).toMatchObject({ surRealisations: true, surService: true })
    expect(avec({ sur_realisations: '0' })).toMatchObject({ surRealisations: false, surService: true })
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

describe('galerieAffichee et chantiersAffiches : ce que le site montre vraiment', () => {
  it('la galerie : aucune photo sous 4, toutes celles de la galerie à partir de 4', () => {
    expect(galerieAffichee([p({}), p({}), p({}), p({ surRealisations: false })])).toEqual([])
    const quatre = [p({}), p({}), p({}), p({}), p({ surRealisations: false })]
    expect(galerieAffichee(quatre)).toEqual(quatre.slice(0, 4))
  })

  it('les chantiers d’un service : aucun sous 3, tous ceux du service à partir de 3', () => {
    const deux = [p({ metier: 'toiture' }), p({ metier: 'toiture' }), p({ metier: 'carrelage' })]
    expect(chantiersAffiches(deux, 'toiture')).toEqual([])
    const trois = [...deux, p({ metier: 'toiture' }), p({ metier: 'toiture', surService: false })]
    expect(chantiersAffiches(trois, 'toiture')).toHaveLength(3)
  })
})

describe('galerieVisible avec la destination', () => {
  it("ne compte que les photos cochées pour la page Réalisations", () => {
    expect(galerieVisible([p({}), p({}), p({}), p({ surRealisations: false })])).toBe(false)
  })
})

describe('pourGalerie et pourService', () => {
  const photos = [
    p({ surRealisations: false }),
    p({ surService: false }),
    p({ metier: 'toiture' }),
  ]
  it('pourGalerie garde les photos cochées pour la page Réalisations', () => {
    expect(pourGalerie(photos)).toHaveLength(2)
  })
  it('pourService garde le métier demandé et les photos cochées pour le service', () => {
    expect(pourService(photos, 'carrelage')).toHaveLength(1)
    expect(pourService(photos, 'toiture')).toHaveLength(1)
    expect(pourService(photos, 'electricite')).toHaveLength(0)
  })
})

describe('dansListe', () => {
  const serviceSeul = p({ surRealisations: false, metier: 'toiture' })
  const lesDeux = p({ metier: 'toiture' })
  const carrelage = p({ surRealisations: false, metier: 'carrelage' })
  it('une photo cochée pour son service seulement n’est pas dans la galerie', () => {
    expect(dansListe(serviceSeul, { liste: 'galerie', metier: null })).toBe(false)
    expect(dansListe(serviceSeul, { liste: 'service', metier: 'toiture' })).toBe(true)
  })
  it('une photo d’un autre métier n’est pas dans la liste du service', () => {
    expect(dansListe(carrelage, { liste: 'service', metier: 'toiture' })).toBe(false)
  })
  it('une photo cochée des deux côtés est dans les deux listes', () => {
    expect(dansListe(lesDeux, { liste: 'galerie', metier: null })).toBe(true)
    expect(dansListe(lesDeux, { liste: 'service', metier: 'toiture' })).toBe(true)
  })
  it('la galerie filtrée ne garde que ce métier', () => {
    expect(dansListe(lesDeux, { liste: 'galerie', metier: 'carrelage' })).toBe(false)
    expect(dansListe(lesDeux, { liste: 'galerie', metier: 'toiture' })).toBe(true)
  })
})

describe('photosDemoAffichees', () => {
  it('montre les démos sauf si on les masque', () => {
    expect(photosDemoAffichees()).toBe(true)
    vi.stubEnv('PHOTOS_DEMO', 'masquees')
    expect(photosDemoAffichees()).toBe(false)
  })
})
