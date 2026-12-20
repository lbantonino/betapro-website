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
let envoyes: Message[]
let supprimerPhotos: ReturnType<typeof vi.fn<(id: string) => Promise<void>>>
let photosDevis: { idDemande: string; creeLe: Date }[]
let adminStockage: StockageJson
let realisations: Photo[]
let supprimerPhoto: ReturnType<typeof vi.fn<(id: string) => Promise<void>>>
let nettoyerAcces: ReturnType<typeof vi.fn<() => Promise<number>>>

const deps = () => ({
  depot,
  limites,
  expediteur: { envoyer: async (m: Message) => void envoyes.push(m) },
  supprimerPhotos,
  listerPhotosDevis: async () => photosDevis,
  maintenant,
  emailSurveillance: 'antonino@example.be',
  admin: { nettoyerAcces, realisations: async () => realisations, stockage: adminStockage, supprimerPhoto },
})

beforeEach(() => {
  depot = depotDemandes(stockageMemoire())
  limites = stockageMemoire()
  envoyes = []
  supprimerPhotos = vi.fn(async () => undefined)
  photosDevis = []
  adminStockage = stockageMemoire()
  realisations = []
  supprimerPhoto = vi.fn(async () => undefined)
  nettoyerAcces = vi.fn(async () => 0)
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
    expect(supprimerPhoto.mock.calls).toEqual([['betapro/realisations/vieille']])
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

  it('relit les choix avant d’effacer : une photo devenue affichée entre-temps est gardée et le nouveau choix n’est pas écrasé', async () => {
    const P0 = 'betapro/site/p0'
    const P1 = 'betapro/site/p1'
    await adminStockage.ecrire(
      'photos-site/toiture',
      choix(P1, {
        avant: { publicId: 'betapro/site/a', alt, remplaceeLe: ilYA(40) },
        aEffacer: [{ publicId: P0, depuis: ilYA(40) }],
      }),
    )
    // Pendant le premier effacement, le client clique « Revenir » : P0 redevient affichée.
    supprimerPhoto.mockImplementation(async () => {
      await adminStockage.ecrire('photos-site/toiture', choix(P0, { avant: null, aEffacer: [{ publicId: P1, depuis: maintenant.toISOString() }] }))
    })
    const r = await entretienMensuel(deps())
    expect(supprimerPhoto.mock.calls).toEqual([['betapro/site/a']])
    expect(r.photosEffacees).toBe(1)
    const c = await adminStockage.lire<{ publicId: string; avant: unknown; aEffacer: unknown[] }>('photos-site/toiture')
    expect(c?.publicId).toBe(P0)
    expect(c?.avant).toBeNull()
    expect(c?.aEffacer).toEqual([{ publicId: P1, depuis: maintenant.toISOString() }])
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
      if (id === 'betapro/realisations/a' || id === 'betapro/site/x') throw new Error('Cloudinary en panne')
    })
    const r = await entretienMensuel(deps())
    expect(supprimerPhoto).toHaveBeenCalledTimes(4)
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
