import { beforeEach, describe, expect, it, vi } from 'vitest'
import { depotDemandes, type DepotDemandes } from '@/lib/demandes/depot'
import type { DemandeDevis, DemandeRappel } from '@/lib/demandes/types'
import type { Message } from '@/lib/emails/envoi'
import { stockageMemoire, type StockageJson } from '@/lib/stockage'
import { IMAGES } from '@/content/images'
import type { Photo } from '@/lib/photos/types'
import { entretienMensuel } from './entretien'

const rappel: DemandeRappel = {
  type: 'rappel',
  id: 'r',
  recueLe: '2026-12-01T10:00:00Z',
  langue: 'fr',
  nom: 'Jean',
  telephone: '+32470123456',
  statut: 'nouvelle',
  jour: '2026-12-02',
  moment: 'soir',
}

const devis: DemandeDevis = {
  type: 'devis',
  id: 'd',
  recueLe: '2026-12-01T10:00:00Z',
  langue: 'nl',
  nom: 'Marie',
  telephone: '+32470123456',
  email: 'marie@example.be',
  statut: 'nouvelle',
  commune: 'Dilbeek',
  travaux: ['toiture'],
  description: 'Dak',
  photos: [],
}

// Le 1er janvier 2027 à 3 h, heure de Bruxelles.
const maintenant = new Date('2027-01-01T02:00:00Z')

let depot: DepotDemandes
let limites: StockageJson
let essais: StockageJson[]
let envoyes: Message[]
let supprimerPhotos: ReturnType<typeof vi.fn<(id: string) => Promise<void>>>
let photosDevis: { idDemande: string; creeLe: Date }[]
let adminStockage: StockageJson
let realisations: Photo[]
let supprimerPhoto: ReturnType<typeof vi.fn<(id: string) => Promise<void>>>
let supprimerRealisations: ReturnType<typeof vi.fn<(ids: string[]) => Promise<string[]>>>
let nettoyerAcces: ReturnType<typeof vi.fn<() => Promise<number>>>
let horloge: () => number

const deps = () => ({
  depot,
  limites,
  essais,
  expediteur: { envoyer: async (m: Message) => void envoyes.push(m) },
  supprimerPhotos,
  listerPhotosDevis: async () => photosDevis,
  maintenant,
  emailSurveillance: 'antonino@example.be',
  admin: {
    nettoyerAcces,
    realisations: async () => realisations,
    stockage: adminStockage,
    espace: { dossierSite: 'betapro/site', dossierRealisations: 'betapro/realisations' },
    supprimerPhoto,
    supprimerRealisations,
  },
  horloge,
})

beforeEach(() => {
  depot = depotDemandes(stockageMemoire())
  limites = stockageMemoire()
  essais = []
  envoyes = []
  supprimerPhotos = vi.fn(async () => undefined)
  photosDevis = []
  adminStockage = stockageMemoire()
  realisations = []
  supprimerPhoto = vi.fn(async () => undefined)
  supprimerRealisations = vi.fn(async (ids: string[]) => ids)
  nettoyerAcces = vi.fn(async () => 0)
  horloge = () => 0
})

describe('entretienMensuel', () => {
  it('efface les demandes de plus de 12 mois, compte celles du mois et prévient', async () => {
    await depot.enregistrer({ ...rappel, id: 'vieux', recueLe: '2025-12-31T10:00:00Z' })
    await depot.enregistrer({ ...devis, id: 'vieux-devis', recueLe: '2025-11-02T10:00:00Z' })
    await depot.enregistrer({ ...rappel, id: 'decembre', recueLe: '2026-12-15T10:00:00Z' })
    await depot.enregistrer({ ...rappel, id: 'janvier-2026', recueLe: '2026-01-01T09:00:00Z' })
    await limites.ecrire('limites/2026123123/abc', 2)
    await limites.ecrire('limites/2027010101/abc', 1)

    const r = await entretienMensuel(deps())

    expect(r).toEqual({ effacees: 2, demandesDuMois: 1, photosOrphelines: 0, emailsEnAttente: 0, photosEffacees: 0 })
    expect((await depot.lister()).map((d) => d.id).sort()).toEqual(['decembre', 'janvier-2026'])
    expect(supprimerPhotos).toHaveBeenCalledTimes(1)
    expect(supprimerPhotos).toHaveBeenCalledWith('vieux-devis')
    expect(envoyes).toHaveLength(1)
    expect(envoyes[0]).toMatchObject({ a: 'antonino@example.be' })
    expect(envoyes[0].texte).toContain('1 demande')
    expect(envoyes[0].texte).toContain('décembre 2026')
    expect(await limites.lister('limites/')).toEqual(['limites/2027010101/abc'])
  })

  it("compte une demande reçue le 31 décembre à 23 h 30 à Bruxelles dans décembre", async () => {
    await depot.enregistrer({ ...devis, id: 'tard', recueLe: '2026-12-31T22:30:00Z' })
    await depot.enregistrer({ ...rappel, id: 'novembre', recueLe: '2026-11-30T23:30:00Z' })
    expect(await entretienMensuel(deps())).toMatchObject({ effacees: 0, demandesDuMois: 2 })
  })

  it("envoie l'e-mail même sans aucune demande", async () => {
    expect(await entretienMensuel(deps())).toMatchObject({ effacees: 0, demandesDuMois: 0 })
    expect(envoyes[0].texte).toContain('0 demande')
  })

  it("garde une demande dont les photos n'ont pas pu être effacées, pour réessayer le mois suivant", async () => {
    await depot.enregistrer({ ...devis, id: 'vieux-devis', recueLe: '2025-11-02T10:00:00Z' })
    supprimerPhotos.mockRejectedValueOnce(new Error('Cloudinary indisponible'))
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    expect(await entretienMensuel(deps())).toMatchObject({ effacees: 0, demandesDuMois: 0 })
    expect((await depot.lister()).map((d) => d.id)).toEqual(['vieux-devis'])
    expect(envoyes).toHaveLength(1)
  })

  it("efface les photos d'un devis jamais envoyé, au bout d'un mois", async () => {
    await depot.enregistrer({ ...devis, id: 'envoye', recueLe: '2026-10-01T10:00:00Z' })
    photosDevis = [
      { idDemande: 'abandonne', creeLe: new Date('2026-11-20T10:00:00Z') },
      { idDemande: 'en-cours', creeLe: new Date('2026-12-20T10:00:00Z') },
      { idDemande: 'envoye', creeLe: new Date('2026-10-01T09:55:00Z') },
    ]
    expect(await entretienMensuel(deps())).toMatchObject({ photosOrphelines: 1 })
    expect(supprimerPhotos).toHaveBeenCalledTimes(1)
    expect(supprimerPhotos).toHaveBeenCalledWith('abandonne')
  })

  it("signale dans le point mensuel les demandes dont l'e-mail à Salvatore n'est pas parti", async () => {
    await depot.enregistrer({ ...rappel, id: 'bloquee', recueLe: '2026-12-15T10:00:00Z', emailEnAttente: true })
    expect(await entretienMensuel(deps())).toMatchObject({ emailsEnAttente: 1 })
    expect(envoyes[0].texte).toContain("1 demande dont l'e-mail à Salvatore n'est pas parti")
  })
})

const JOUR = 24 * 60 * 60 * 1000
const ilYA = (jours: number) => new Date(maintenant.getTime() - jours * JOUR).toISOString()

const photo = (publicId: string, corbeilleLe: string | null): Photo => ({
  publicId,
  largeur: 1600,
  hauteur: 1200,
  titre: { fr: 'A', nl: 'A' },
  legende: { fr: '', nl: '' },
  metier: 'carrelage',
  publiee: true,
  ordre: 1,
  demo: false,
  creeeLe: '2026-01-01T00:00:00Z',
  corbeilleLe,
  nlAVerifier: false,
  surRealisations: true,
  surService: true,
})

const alt = { fr: 'Texte', nl: 'Tekst' }
const choix = (publicId: string, extra: Record<string, unknown> = {}) => ({
  publicId,
  alt,
  altNlAVerifier: false,
  remplaceeLe: ilYA(100),
  avant: null,
  aEffacer: [],
  ...extra,
})

describe('entretien mensuel de l’admin', () => {
  it('efface une réalisation à la corbeille depuis 31 jours et garde celle de 29 jours', async () => {
    realisations = [
      photo('betapro/realisations/vieille', ilYA(31)),
      photo('betapro/realisations/recente', ilYA(29)),
      photo('betapro/realisations/active', null),
    ]
    const r = await entretienMensuel(deps())
    expect(supprimerRealisations.mock.calls).toEqual([[['betapro/realisations/vieille']]])
    expect(supprimerPhoto).not.toHaveBeenCalled()
    expect(r.photosEffacees).toBe(1)
  })

  it('efface une photo d’avant remplacée depuis 31 jours et passe avant à null', async () => {
    await adminStockage.ecrire(
      'photos-site/toiture',
      choix('betapro/site/nouvelle', { avant: { publicId: 'betapro/site/ancienne', alt, remplaceeLe: ilYA(31) } }),
    )
    const r = await entretienMensuel(deps())
    expect(supprimerPhoto).toHaveBeenCalledWith('betapro/site/ancienne')
    expect((await adminStockage.lire<{ avant: unknown }>('photos-site/toiture'))?.avant).toBeNull()
    expect(r.photosEffacees).toBe(1)
  })

  it('garde une photo d’avant remplacée depuis 29 jours', async () => {
    const c = choix('betapro/site/nouvelle', { avant: { publicId: 'betapro/site/ancienne', alt, remplaceeLe: ilYA(29) } })
    await adminStockage.ecrire('photos-site/toiture', c)
    await entretienMensuel(deps())
    expect(supprimerPhoto).not.toHaveBeenCalled()
    expect(await adminStockage.lire('photos-site/toiture')).toEqual(c)
  })

  it('efface une entrée de aEffacer de plus de 30 jours et la retire de la liste', async () => {
    await adminStockage.ecrire(
      'photos-site/toiture',
      choix('betapro/site/nouvelle', {
        aEffacer: [
          { publicId: 'betapro/site/vieille', depuis: ilYA(31) },
          { publicId: 'betapro/site/recente', depuis: ilYA(29) },
        ],
      }),
    )
    const r = await entretienMensuel(deps())
    expect(supprimerPhoto.mock.calls).toEqual([['betapro/site/vieille']])
    expect((await adminStockage.lire<{ aEffacer: unknown }>('photos-site/toiture'))?.aEffacer).toEqual([
      { publicId: 'betapro/site/recente', depuis: ilYA(29) },
    ])
    expect(r.photosEffacees).toBe(1)
  })

  it('n’efface jamais une photo par défaut citée dans IMAGES, même quittée et plus affichée nulle part', async () => {
    // Premier remplacement de la photo par défaut de « toiture » : elle n'est plus affichée.
    await adminStockage.ecrire(
      'photos-site/toiture',
      choix('betapro/site/nouvelle', {
        avant: { publicId: IMAGES.toiture.publicId, alt, remplaceeLe: ilYA(60) },
        aEffacer: [{ publicId: IMAGES.toiture.publicId, depuis: ilYA(60) }],
      }),
    )
    const r = await entretienMensuel(deps())
    expect(supprimerPhoto).not.toHaveBeenCalled()
    const c = await adminStockage.lire<{ aEffacer: unknown[]; avant: unknown }>('photos-site/toiture')
    expect(c?.aEffacer).toEqual([])
    expect(c?.avant).toBeNull()
    expect(r.photosEffacees).toBe(0)
  })

  it('recalcule les photos affichées juste avant chaque clé : une photo devenue affichée pendant la clé précédente est gardée', async () => {
    const P0 = 'betapro/site/p0'
    await adminStockage.ecrire('photos-site/plomberie', choix('betapro/site/q', { avant: { publicId: 'betapro/site/b', alt, remplaceeLe: ilYA(40) } }))
    await adminStockage.ecrire('photos-site/toiture', choix('betapro/site/p1', { aEffacer: [{ publicId: P0, depuis: ilYA(40) }] }))
    // Pendant l'effacement de « plomberie », P0 devient la photo affichée de « carrelage ».
    supprimerPhoto.mockImplementation(async (id) => {
      if (id === 'betapro/site/b') await adminStockage.ecrire('photos-site/carrelage', choix(P0))
    })
    const r = await entretienMensuel(deps())
    expect(supprimerPhoto.mock.calls).toEqual([['betapro/site/b']])
    expect(r.photosEffacees).toBe(1)
    expect((await adminStockage.lire<{ aEffacer: unknown[] }>('photos-site/toiture'))?.aEffacer).toEqual([])
  })

  it('relit le choix avant de l’écrire : une modification faite pendant l’effacement n’est pas écrasée', async () => {
    await adminStockage.ecrire('photos-site/toiture', choix('betapro/site/p1', { avant: { publicId: 'betapro/site/a', alt, remplaceeLe: ilYA(40) } }))
    // Pendant l'effacement, le client corrige le texte de la photo affichée.
    const corrige = { fr: 'Nouveau', nl: 'Nieuw' }
    supprimerPhoto.mockImplementation(async () => {
      const c = await adminStockage.lire<Record<string, unknown>>('photos-site/toiture')
      await adminStockage.ecrire('photos-site/toiture', { ...c, alt: corrige })
    })
    await entretienMensuel(deps())
    const c = await adminStockage.lire<{ publicId: string; avant: unknown; alt: unknown }>('photos-site/toiture')
    expect(c?.publicId).toBe('betapro/site/p1')
    expect(c?.avant).toBeNull()
    expect(c?.alt).toEqual(corrige)
  })

  it('ne relit les photos affichées qu’une fois par clé, et une seule fois pour toutes les réalisations', async () => {
    await adminStockage.ecrire(
      'photos-site/toiture',
      choix('betapro/site/n', {
        avant: { publicId: 'betapro/site/a', alt, remplaceeLe: ilYA(40) },
        aEffacer: [
          { publicId: 'betapro/site/x', depuis: ilYA(40) },
          { publicId: 'betapro/site/y', depuis: ilYA(40) },
        ],
      }),
    )
    realisations = Array.from({ length: 5 }, (_, i) => photo(`betapro/realisations/r${i}`, ilYA(40)))
    const lister = vi.spyOn(adminStockage, 'lister')
    const r = await entretienMensuel(deps())
    expect(r.photosEffacees).toBe(8)
    // Une lecture pour connaître les clés, une pour les protections de « toiture »,
    // une seule pour les photos affichées avant la purge des réalisations (pas une par photo).
    expect(lister).toHaveBeenCalledTimes(3)
  })

  it('n’efface pas une photo encore affichée pour une autre clé', async () => {
    await adminStockage.ecrire('photos-site/plomberie', choix('betapro/site/partagee'))
    await adminStockage.ecrire(
      'photos-site/toiture',
      choix('betapro/site/autre', { aEffacer: [{ publicId: 'betapro/site/partagee', depuis: ilYA(60) }] }),
    )
    await entretienMensuel(deps())
    expect(supprimerPhoto).not.toHaveBeenCalled()
    expect((await adminStockage.lire<{ aEffacer: unknown[] }>('photos-site/toiture'))?.aEffacer).toEqual([])
  })

  it('n’écrit pas le choix quand rien n’a changé', async () => {
    await adminStockage.ecrire('photos-site/toiture', choix('betapro/site/nouvelle'))
    const ecrire = vi.spyOn(adminStockage, 'ecrire')
    await entretienMensuel(deps())
    expect(ecrire).not.toHaveBeenCalled()
  })

  it('appelle nettoyerAcces sans que son nombre ni son erreur bloquent le reste', async () => {
    const erreur = vi.spyOn(console, 'error').mockImplementation(() => {})
    nettoyerAcces.mockRejectedValue(new Error('panne'))
    realisations = [photo('betapro/realisations/vieille', ilYA(40))]
    const r = await entretienMensuel(deps())
    expect(nettoyerAcces).toHaveBeenCalledTimes(1)
    expect(r.photosEffacees).toBe(1)
    expect(envoyes).toHaveLength(1)
    erreur.mockRestore()
  })

  it('une erreur Cloudinary laisse la photo pour le mois suivant sans arrêter les autres ni le point mensuel', async () => {
    const erreur = vi.spyOn(console, 'error').mockImplementation(() => {})
    realisations = [photo('betapro/realisations/a', ilYA(40)), photo('betapro/realisations/b', ilYA(40))]
    await adminStockage.ecrire(
      'photos-site/toiture',
      choix('betapro/site/nouvelle', {
        avant: { publicId: 'betapro/site/avant', alt, remplaceeLe: ilYA(40) },
        aEffacer: [{ publicId: 'betapro/site/x', depuis: ilYA(40) }],
      }),
    )
    supprimerPhoto.mockImplementation(async (id) => {
      if (id === 'betapro/site/x') throw new Error('Cloudinary en panne')
    })
    // Dans le lot, Cloudinary n'efface que « b ».
    supprimerRealisations.mockResolvedValue(['betapro/realisations/b'])
    const r = await entretienMensuel(deps())
    expect(supprimerPhoto).toHaveBeenCalledTimes(2)
    expect(supprimerRealisations.mock.calls).toEqual([[['betapro/realisations/a', 'betapro/realisations/b']]])
    expect(r.photosEffacees).toBe(2)
    const c = await adminStockage.lire<{ aEffacer: unknown[]; avant: unknown }>('photos-site/toiture')
    expect(c?.aEffacer).toEqual([{ publicId: 'betapro/site/x', depuis: ilYA(40) }])
    expect(c?.avant).toBeNull()
    expect(erreur).toHaveBeenCalledTimes(2)
    expect(envoyes).toHaveLength(1)
    erreur.mockRestore()
  })

  it('reprend le nombre de photos effacées dans le point mensuel', async () => {
    realisations = [photo('betapro/realisations/vieille', ilYA(40))]
    await entretienMensuel(deps())
    expect(envoyes[0].texte).toContain('1 photo ')
  })

  it('une erreur de lecture des réalisations n’arrête ni les photos fixes ni le point mensuel', async () => {
    const erreur = vi.spyOn(console, 'error').mockImplementation(() => {})
    const d = deps()
    d.admin.realisations = async () => {
      throw new Error('Cloudinary en panne')
    }
    await adminStockage.ecrire('photos-site/toiture', choix('betapro/site/n', { aEffacer: [{ publicId: 'betapro/site/x', depuis: ilYA(40) }] }))
    const r = await entretienMensuel(d)
    expect(r.photosEffacees).toBe(1)
    expect(envoyes).toHaveLength(1)
    erreur.mockRestore()
  })
})

describe('entretien mensuel : lots, budget de temps et dossiers', () => {
  it('efface les réalisations par lots de 100', async () => {
    realisations = Array.from({ length: 250 }, (_, i) => photo(`betapro/realisations/r${i}`, ilYA(40)))
    const r = await entretienMensuel(deps())
    expect(supprimerRealisations.mock.calls.map(([lot]) => lot.length)).toEqual([100, 100, 50])
    expect(supprimerRealisations.mock.calls.flatMap(([lot]) => lot)).toEqual(realisations.map((p) => p.publicId))
    expect(supprimerPhoto).not.toHaveBeenCalled()
    expect(r.photosEffacees).toBe(250)
  })

  it('un lot en panne laisse ses photos pour le mois suivant sans arrêter les autres lots', async () => {
    const erreur = vi.spyOn(console, 'error').mockImplementation(() => {})
    realisations = Array.from({ length: 150 }, (_, i) => photo(`betapro/realisations/r${i}`, ilYA(40)))
    supprimerRealisations.mockRejectedValueOnce(new Error('Cloudinary en panne'))
    const r = await entretienMensuel(deps())
    expect(supprimerRealisations).toHaveBeenCalledTimes(2)
    expect(r.photosEffacees).toBe(50)
    expect(erreur).toHaveBeenCalledTimes(1)
    expect(envoyes).toHaveLength(1)
    erreur.mockRestore()
  })

  it('au-delà du budget de temps, arrête le ménage mais vide les compteurs et envoie quand même le point mensuel', async () => {
    const avertissement = vi.spyOn(console, 'warn').mockImplementation(() => {})
    realisations = Array.from({ length: 250 }, (_, i) => photo(`betapro/realisations/r${i}`, ilYA(40)))
    await adminStockage.ecrire('photos-site/plomberie', choix('betapro/site/q', { avant: { publicId: 'betapro/site/b', alt, remplaceeLe: ilYA(40) } }))
    await adminStockage.ecrire('photos-site/toiture', choix('betapro/site/n', { avant: { publicId: 'betapro/site/a', alt, remplaceeLe: ilYA(40) } }))
    await limites.ecrire('limites/2026123123/abc', 2)
    // Chaque effacement prend 8 secondes.
    let temps = 0
    horloge = () => temps
    supprimerPhoto.mockImplementation(async () => {
      temps += 8000
    })
    supprimerRealisations.mockImplementation(async (ids) => {
      temps += 8000
      return ids
    })
    const r = await entretienMensuel(deps())
    // 0 s : « plomberie » ; 8 s : « toiture » ; 16 s : premier lot ; 24 s : budget dépassé.
    expect(supprimerPhoto.mock.calls).toEqual([['betapro/site/b'], ['betapro/site/a']])
    expect(supprimerRealisations).toHaveBeenCalledTimes(1)
    expect(nettoyerAcces).not.toHaveBeenCalled()
    expect(r.photosEffacees).toBe(102)
    expect(await limites.lister('limites/')).toEqual([])
    expect(envoyes).toHaveLength(1)
    expect(envoyes[0].texte).toContain('102 photo')
    expect(avertissement).toHaveBeenCalledTimes(1)
    avertissement.mockRestore()
  })

  it('le point mensuel part avant l’effacement des compteurs, qui s’arrête avant la coupure de Netlify', async () => {
    for (let i = 0; i < 100; i++) await limites.ecrire(`limites/2026122010/robot-${i}`, 1)
    let temps = 0
    horloge = () => temps
    const supprimer = limites.supprimer
    limites.supprimer = async (cle) => {
      expect(envoyes).toHaveLength(1)
      temps += 1000
      await supprimer(cle)
    }
    await entretienMensuel(deps())
    const restants = (await limites.lister('limites/')).length
    expect(restants).toBeGreaterThan(0)
    expect(restants).toBeLessThan(100)
  })

  it('un magasin de compteurs en panne n’empêche pas le point mensuel', async () => {
    const erreur = vi.spyOn(console, 'error').mockImplementation(() => {})
    limites.lister = async () => Promise.reject(new Error('panne'))
    await entretienMensuel(deps())
    expect(envoyes).toHaveLength(1)
    erreur.mockRestore()
  })

  it('efface les demandes et les compteurs des aperçus, qui ne sont que des essais', async () => {
    const [demandesEssai, limitesEssai] = [stockageMemoire(), stockageMemoire()]
    await demandesEssai.ecrire('demandes/essai', { ...rappel, id: 'essai' })
    await limitesEssai.ecrire('limites/2027010101/abc-1', 1)
    await depot.enregistrer({ ...rappel, id: 'vraie', recueLe: '2026-12-15T10:00:00Z' })
    essais = [demandesEssai, limitesEssai]
    await entretienMensuel(deps())
    expect(await demandesEssai.lister('')).toEqual([])
    expect(await limitesEssai.lister('')).toEqual([])
    expect(await depot.lister()).toHaveLength(1)
  })

  it('au-delà du budget de temps, garde les vieilles demandes pour le mois suivant', async () => {
    const avertissement = vi.spyOn(console, 'warn').mockImplementation(() => {})
    await depot.enregistrer({ ...devis, id: 'vieux-1', recueLe: '2025-11-02T10:00:00Z' })
    await depot.enregistrer({ ...devis, id: 'vieux-2', recueLe: '2025-11-03T10:00:00Z' })
    photosDevis = [{ idDemande: 'abandonne', creeLe: new Date('2026-11-20T10:00:00Z') }]
    let temps = 0
    horloge = () => temps
    supprimerPhotos.mockImplementation(async () => {
      temps += 25000
    })
    const r = await entretienMensuel(deps())
    expect(r.effacees).toBe(1)
    expect(r.photosOrphelines).toBe(0)
    expect(supprimerPhotos).toHaveBeenCalledTimes(1)
    expect(await depot.lister()).toHaveLength(1)
    expect(envoyes).toHaveLength(1)
    avertissement.mockRestore()
  })

  it('n’efface jamais une photo hors du dossier attendu, et le note', async () => {
    const erreur = vi.spyOn(console, 'error').mockImplementation(() => {})
    await adminStockage.ecrire(
      'photos-site/toiture',
      choix('betapro/site/n', {
        avant: { publicId: 'betapro/realisations/intrus', alt, remplaceeLe: ilYA(40) },
        aEffacer: [
          { publicId: 'betapro/demandes/abc/photo', depuis: ilYA(40) },
          { publicId: 'betapro/site/sous/dossier', depuis: ilYA(40) },
          { publicId: 'betapro/site/ok', depuis: ilYA(40) },
        ],
      }),
    )
    realisations = [photo('betapro/site/pas-une-realisation', ilYA(40)), photo('betapro/realisations/vieille', ilYA(40))]
    const r = await entretienMensuel(deps())
    expect(supprimerPhoto.mock.calls).toEqual([['betapro/site/ok']])
    expect(supprimerRealisations.mock.calls).toEqual([[['betapro/realisations/vieille']]])
    expect(r.photosEffacees).toBe(2)
    // 3 notes : deux entrées de aEffacer et une « réalisation » du dossier du site. La
    // « photo d'avant » du dossier réalisations est ôtée du choix sans erreur ni effacement.
    expect(erreur).toHaveBeenCalledTimes(3)
    expect(erreur.mock.calls.every(([m]) => String(m).includes('hors du dossier'))).toBe(true)
    // Rien n'est retiré de la liste pour ce qui n'a pas été effacé.
    const c = await adminStockage.lire<{ aEffacer: { publicId: string }[]; avant: unknown }>('photos-site/toiture')
    expect(c?.aEffacer.map((e) => e.publicId)).toEqual(['betapro/demandes/abc/photo', 'betapro/site/sous/dossier'])
    expect(c?.avant).toBeNull()
    erreur.mockRestore()
  })
})

describe('entretien mensuel : réalisations utilisées comme fond', () => {
  it('une « photo d’avant » du dossier réalisations expirée est retirée du choix sans appel à supprimerPhoto', async () => {
    await adminStockage.ecrire(
      'photos-site/toiture',
      choix('betapro/site/n', { avant: { publicId: 'betapro/realisations/r1', alt, remplaceeLe: ilYA(31) } }),
    )
    const r = await entretienMensuel(deps())
    expect(supprimerPhoto).not.toHaveBeenCalled()
    expect(supprimerRealisations).not.toHaveBeenCalled()
    expect((await adminStockage.lire<{ avant: unknown }>('photos-site/toiture'))?.avant).toBeNull()
    expect(r.photosEffacees).toBe(0)
  })

  it('une entrée aEffacer du dossier réalisations est retirée du choix sans appel à supprimerPhoto', async () => {
    await adminStockage.ecrire(
      'photos-site/toiture',
      choix('betapro/site/n', { aEffacer: [{ publicId: 'betapro/realisations/r1', depuis: ilYA(40) }] }),
    )
    await entretienMensuel(deps())
    expect(supprimerPhoto).not.toHaveBeenCalled()
    expect((await adminStockage.lire<{ aEffacer: unknown }>('photos-site/toiture'))?.aEffacer).toEqual([])
  })

  it('une réalisation à la corbeille depuis 31 jours, photo actuelle d’un emplacement, n’est pas effacée ; le mois suivant, plus utilisée, elle l’est', async () => {
    realisations = [photo('betapro/realisations/fond', ilYA(31))]
    await adminStockage.ecrire('photos-site/heros', choix('betapro/realisations/fond'))
    let r = await entretienMensuel(deps())
    expect(supprimerRealisations).not.toHaveBeenCalled()
    expect(r.photosEffacees).toBe(0)
    await adminStockage.ecrire('photos-site/heros', choix('betapro/site/autre'))
    r = await entretienMensuel(deps())
    expect(supprimerRealisations.mock.calls).toEqual([[['betapro/realisations/fond']]])
    expect(r.photosEffacees).toBe(1)
  })

  it('idem quand elle est la « photo d’avant » d’un emplacement (encore récente)', async () => {
    realisations = [photo('betapro/realisations/fond', ilYA(31)), photo('betapro/realisations/libre', ilYA(31))]
    await adminStockage.ecrire(
      'photos-site/heros',
      choix('betapro/site/n', { avant: { publicId: 'betapro/realisations/fond', alt, remplaceeLe: ilYA(5) } }),
    )
    await entretienMensuel(deps())
    expect(supprimerRealisations.mock.calls).toEqual([[['betapro/realisations/libre']]])
  })

  it('si les choix ne se lisent pas, aucune réalisation n’est effacée ce mois-ci, et l’erreur est notée', async () => {
    const erreur = vi.spyOn(console, 'error').mockImplementation(() => {})
    realisations = [photo('betapro/realisations/vieille', ilYA(31))]
    const d = deps()
    const vrai = adminStockage.lister.bind(adminStockage)
    let appels = 0
    d.admin.stockage = { ...adminStockage, lister: async (p: string) => (++appels > 1 ? Promise.reject(new Error('panne')) : vrai(p)) } as StockageJson
    // 1er appel : clés des photos fixes (vide) ; 2e : lecture avant la purge des réalisations.
    const r = await entretienMensuel(d)
    expect(supprimerRealisations).not.toHaveBeenCalled()
    expect(r.photosEffacees).toBe(0)
    expect(envoyes).toHaveLength(1)
    expect(erreur).toHaveBeenCalled()
    erreur.mockRestore()
  })
})
