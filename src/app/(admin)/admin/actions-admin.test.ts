import { beforeEach, describe, expect, it, vi } from 'vitest'
import { espaceAdmin } from '@/lib/admin/espace'
import type { EcrivainRealisations } from '@/lib/admin/realisations'
import type { Traducteur } from '@/lib/admin/traduction'
import type { Photo } from '@/lib/photos/types'
import { stockageMemoire, type StockageJson } from '@/lib/stockage'

/* Les dix actions des réalisations et des photos du site, passées une à une :
   sans session, rien ne s'exécute ; avec des arguments invalides, rien ne
   s'écrit ; en cas de succès, le site est rafraîchi avec la bonne étiquette.
   La logique (realisations.ts, choix.ts) est la vraie, sur des dépendances en
   mémoire ; seuls Next, la session et Cloudinary sont simulés. */

const etat = vi.hoisted(() => ({
  sessionCourante: vi.fn(),
  updateTag: vi.fn(),
  resource: vi.fn(),
  signer: vi.fn(),
  dependancesRealisations: vi.fn(),
  dependancesPhotosSite: vi.fn(),
  chercher: vi.fn(),
}))

vi.mock('next/cache', () => ({ updateTag: etat.updateTag }))
vi.mock('@/lib/admin/serveur', () => ({ sessionCourante: etat.sessionCourante }))
vi.mock('@/lib/admin/dependances', () => ({
  dependancesRealisations: etat.dependancesRealisations,
  dependancesPhotosSite: etat.dependancesPhotosSite,
}))
vi.mock('@/lib/admin/signature', () => ({ signerEnvoiAdmin: etat.signer }))
vi.mock('@/lib/photos/chercher', () => ({ chercherRealisations: etat.chercher }))
vi.mock('@/lib/photos/cloudinary', () => ({ cloudinary: { api: { resource: etat.resource } }, configurer: () => true }))

import * as actionsPhotos from './actions-photos'
import * as actionsRealisations from './actions-realisations'

const {
  changerPublicationAction,
  corbeilleAction,
  deplacerAction,
  modifierAction,
  publierAction,
  restaurerAction,
  signerEnvoiAction,
} = actionsRealisations
const { remplacerAction, revenirAction, texteAltAction } = actionsPhotos

const espace = espaceAdmin({})
const MAINTENANT = new Date('2026-12-18T10:00:00Z')
const SESSION = { personne: { email: 'c@x.be', prenom: 'Salvatore', role: 'client' }, creeeLe: '', expireLe: '' }
const idRealisation = (nom: string) => `${espace.dossierRealisations}/${nom}`
const idSite = (nom: string) => `${espace.dossierSite}/${nom}`

const photo = (nom: string, ordre: number, corbeilleLe: string | null = null): Photo => ({
  publicId: idRealisation(nom),
  largeur: 1600,
  hauteur: 1200,
  titre: { fr: `Titre ${nom}`, nl: `Titel ${nom}` },
  legende: { fr: '', nl: '' },
  metier: 'carrelage',
  publiee: true,
  ordre,
  demo: false,
  creeeLe: '2026-12-01T00:00:00Z',
  corbeilleLe,
  nlAVerifier: false,
  surRealisations: true,
  surService: true,
})

const alt = { fr: 'Un toit', nl: 'Een dak' }
const modification = { metier: 'carrelage' as const, titreFr: 'Nouveau titre', legendeFr: '', titreNl: 'Titel a', legendeNl: '', surRealisations: true, surService: true }
const nouvelle = { publicId: idSite('nouvelle'), position: '50% 50%', altFr: 'Un toit neuf', altNl: 'Een nieuw dak' }
const saisie = { publicId: idRealisation('nouvelle'), metier: 'carrelage' as const, titreFr: 'Une cuisine', legendeFr: '', surRealisations: true, surService: true }

let ecrivain: { [K in keyof EcrivainRealisations]: ReturnType<typeof vi.fn> }
let stockage: StockageJson
let traducteur: { traduire: ReturnType<typeof vi.fn>; usage: ReturnType<typeof vi.fn> }
let espionsStockage: ReturnType<typeof vi.spyOn>[]

beforeEach(async () => {
  vi.clearAllMocks()
  vi.spyOn(console, 'error').mockImplementation(() => undefined)

  ecrivain = {
    ecrireContexte: vi.fn(async () => undefined),
    etiqueter: vi.fn(async () => undefined),
    supprimer: vi.fn(async () => undefined),
    supprimerLot: vi.fn(async (ids: string[]) => ids),
  }
  traducteur = {
    traduire: vi.fn(async (textes: string[]) => ({ etat: 'ok', textes: textes.map((t) => `NL:${t}`) })),
    usage: vi.fn(async () => null),
  }
  stockage = stockageMemoire()
  await stockage.ecrire('photos-site/toiture', {
    publicId: idSite('actuelle'),
    alt,
    altNlAVerifier: false,
    remplaceeLe: '2026-12-10T10:00:00Z',
    avant: { publicId: idSite('ancienne'), alt, remplaceeLe: '2026-12-10T10:00:00Z' },
    aEffacer: [],
  })
  espionsStockage = (['lire', 'ecrire', 'lister', 'supprimer'] as const).map((m) => vi.spyOn(stockage, m))

  const photos = [photo('a', 1), photo('b', 2), photo('c', 3, '2026-12-13T10:00:00Z')]
  const traduction = {
    traducteur: traducteur as unknown as Traducteur,
    stockage,
    expediteur: { envoyer: async () => undefined },
    emailDeveloppeur: 'd@x.be',
  }
  etat.dependancesRealisations.mockImplementation(() => ({
    lister: async () => photos,
    ecrivain,
    espace,
    traduction,
    maintenant: () => MAINTENANT,
  }))
  etat.dependancesPhotosSite.mockImplementation(() => ({ stockage, espace, traduction, maintenant: () => MAINTENANT }))
  etat.resource.mockResolvedValue({ width: 2000 })
  etat.chercher.mockResolvedValue(photos)
  etat.signer.mockReturnValue({ cloudName: 'demo', apiKey: 'k', timestamp: 1, signature: 's', dossier: 'd', type: 'upload', formats: 'jpg', transformation: 'fl_force_strip' })
  etat.sessionCourante.mockResolvedValue(SESSION)
})

type Cas = {
  nom: string
  succes: () => Promise<unknown>
  invalide: () => Promise<unknown>
  /** L'étiquette rafraîchie après un succès ; null pour une action qui n'écrit rien. */
  etiquette: 'photos' | 'photos-site' | null
}

const CAS: Cas[] = [
  {
    nom: 'signerEnvoiAction',
    succes: () => signerEnvoiAction('realisations'),
    invalide: () => signerEnvoiAction('autre' as never),
    etiquette: null,
  },
  {
    nom: 'publierAction',
    succes: () => publierAction([saisie]),
    invalide: () => publierAction([{ ...saisie, metier: 'inconnu' as never }]),
    etiquette: 'photos',
  },
  {
    nom: 'modifierAction',
    succes: () => modifierAction('a', modification),
    invalide: () => modifierAction('a/b', modification),
    etiquette: 'photos',
  },
  {
    nom: 'changerPublicationAction',
    succes: () => changerPublicationAction('a', false),
    invalide: () => changerPublicationAction('a', 'oui' as never),
    etiquette: 'photos',
  },
  {
    nom: 'deplacerAction',
    succes: () => deplacerAction('b', -1, { liste: 'galerie', metier: null }),
    invalide: () => deplacerAction('b', -1, { liste: 'galerie' } as never),
    etiquette: 'photos',
  },
  {
    nom: 'corbeilleAction',
    succes: () => corbeilleAction('a'),
    invalide: () => corbeilleAction(''),
    etiquette: 'photos',
  },
  {
    nom: 'restaurerAction',
    succes: () => restaurerAction('c'),
    invalide: () => restaurerAction('x/c'),
    etiquette: 'photos',
  },
  {
    nom: 'remplacerAction',
    succes: () => remplacerAction('toiture', nouvelle),
    invalide: () => remplacerAction('inconnue', nouvelle),
    etiquette: 'photos-site',
  },
  {
    nom: 'revenirAction',
    succes: () => revenirAction('toiture'),
    invalide: () => revenirAction('inconnue'),
    etiquette: 'photos-site',
  },
  {
    nom: 'texteAltAction',
    succes: () => texteAltAction('toiture', { altFr: 'Un toit refait', altNl: '' }),
    invalide: () => texteAltAction('toiture', { altFr: 'Un toit refait' } as never),
    etiquette: 'photos-site',
  },
]

function rienNaBouge() {
  for (const f of Object.values(ecrivain)) expect(f).not.toHaveBeenCalled()
  for (const espion of espionsStockage) expect(espion).not.toHaveBeenCalled()
  expect(traducteur.traduire).not.toHaveBeenCalled()
  expect(etat.resource).not.toHaveBeenCalled()
  expect(etat.signer).not.toHaveBeenCalled()
  expect(etat.updateTag).not.toHaveBeenCalled()
}

describe('actions de l’admin', () => {
  it('couvre toutes les actions exportées', () => {
    const exportees = [...Object.keys(actionsRealisations), ...Object.keys(actionsPhotos)].sort()
    expect(CAS.map((c) => c.nom).sort()).toEqual(exportees)
  })

  describe.each(CAS)('$nom', (cas) => {
    it('sans session : « session_expiree », sans rien lire, écrire ni rafraîchir', async () => {
      etat.sessionCourante.mockResolvedValue(null)
      expect(await cas.succes()).toEqual({ etat: 'session_expiree' })
      expect(etat.dependancesRealisations).not.toHaveBeenCalled()
      expect(etat.dependancesPhotosSite).not.toHaveBeenCalled()
      rienNaBouge()
    })

    it('avec des arguments invalides : refus, sans écriture', async () => {
      expect(await cas.invalide()).toEqual({ etat: 'erreur_technique' })
      rienNaBouge()
    })

    it('en cas de succès : rafraîchit la bonne étiquette', async () => {
      const r = await cas.succes()
      if (cas.etiquette === null) {
        expect(r).toMatchObject({ signature: 's' })
        expect(etat.signer).toHaveBeenCalledWith('realisations', espace, expect.any(Date))
        expect(etat.updateTag).not.toHaveBeenCalled()
        return
      }
      // La publication dit aussi ce qu'il est advenu du néerlandais.
      expect(r).toMatchObject({ etat: 'ok' })
      expect(etat.updateTag.mock.calls).toEqual([[cas.etiquette]])
      const ecritures =
        cas.etiquette === 'photos' ? ecrivain.ecrireContexte.mock.calls.length : (stockage.ecrire as ReturnType<typeof vi.fn>).mock.calls.length
      expect(ecritures).toBeGreaterThan(0)
    })
  })

  it('remplacerAction : une photo hors du dossier du site est refusée sans interroger Cloudinary', async () => {
    for (const publicId of ['betapro/site/intruse', 'essai/betapro/autre/x', idSite('sous/dossier'), `${espace.dossierSite}/`]) {
      expect(await remplacerAction('toiture', { ...nouvelle, publicId })).toEqual({ etat: 'refuse', raison: 'hors_dossier' })
    }
    expect(etat.resource).not.toHaveBeenCalled()
    expect(stockage.ecrire).not.toHaveBeenCalled()
    expect(etat.updateTag).not.toHaveBeenCalled()
  })

  it('remplacerAction : une réalisation publiée sert de fond ; sa largeur vient de la liste des réalisations, pas de Cloudinary', async () => {
    expect(await remplacerAction('toiture', { ...nouvelle, publicId: idRealisation('a') })).toEqual({ etat: 'ok' })
    expect(etat.resource).not.toHaveBeenCalled()
    expect(etat.chercher).toHaveBeenCalledWith(espace)
    expect((await stockage.lire<{ publicId: string }>('photos-site/toiture'))?.publicId).toBe(idRealisation('a'))
    expect(etat.updateTag.mock.calls).toEqual([['photos-site']])
  })

  it('remplacerAction : une réalisation inexistante, à la corbeille ou venue d\'ailleurs est refusée sans écriture', async () => {
    for (const publicId of [idRealisation('c'), idRealisation('fantome')]) {
      expect(await remplacerAction('toiture', { ...nouvelle, publicId })).toEqual({ etat: 'refuse', raison: 'introuvable' })
    }
    for (const publicId of [`${espace.dossierRealisations}/sous/a`, 'betapro/realisations/a', `${espace.dossierRealisations}/`]) {
      expect(await remplacerAction('toiture', { ...nouvelle, publicId })).toEqual({ etat: 'refuse', raison: 'hors_dossier' })
    }
    expect(etat.resource).not.toHaveBeenCalled()
    expect(stockage.ecrire).not.toHaveBeenCalled()
    expect(etat.updateTag).not.toHaveBeenCalled()
  })

  it('remplacerAction : une réalisation trop étroite donne trop_petite', async () => {
    etat.chercher.mockResolvedValue([{ ...photo('a', 1), largeur: 1000 }])
    expect(await remplacerAction('heros', { ...nouvelle, publicId: idRealisation('a') })).toEqual({ etat: 'refuse', raison: 'trop_petite' })
    expect(etat.resource).not.toHaveBeenCalled()
    expect(stockage.ecrire).not.toHaveBeenCalled()
  })

  it('remplacerAction : la largeur vient de Cloudinary, jamais du navigateur', async () => {
    etat.resource.mockResolvedValue({ width: 400 })
    expect(await remplacerAction('toiture', { ...nouvelle, largeur: 5000 } as never)).toEqual({ etat: 'erreur_technique' })
    expect(await remplacerAction('toiture', nouvelle)).toEqual({ etat: 'refuse', raison: 'trop_petite' })
    expect(etat.resource).toHaveBeenCalledWith(nouvelle.publicId)
    expect(etat.updateTag).not.toHaveBeenCalled()
  })

  it.each([
    [{ liste: 'galerie' }],
    [{ liste: 'service', metier: null }],
    [{ liste: 'service', metier: 'inconnu' }],
    [{ liste: 'galerie', metier: null, trop: 1 }],
    [{ liste: 'autre', metier: null }],
    [null],
  ])('deplacerAction : une liste mal formée (%j) est refusée sans écriture', async (vue) => {
    expect(await deplacerAction('b', -1, vue as never)).toEqual({ etat: 'erreur_technique' })
    rienNaBouge()
  })

  it('deplacerAction : un sens autre que -1 ou 1 est refusé sans écriture', async () => {
    expect(await deplacerAction('b', 2 as never, { liste: 'galerie', metier: null })).toEqual({ etat: 'erreur_technique' })
    rienNaBouge()
  })

  it('un refus de la logique ne rafraîchit pas le site', async () => {
    expect(await corbeilleAction('inconnue')).toEqual({ etat: 'refuse', raison: 'introuvable' })
    expect(etat.updateTag).not.toHaveBeenCalled()
  })
})
