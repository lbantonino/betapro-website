import { beforeEach, describe, expect, it, vi } from 'vitest'
import { depotDemandes, type DepotDemandes } from '@/lib/demandes/depot'
import type { DemandeDevis, DemandeRappel } from '@/lib/demandes/types'
import type { Message } from '@/lib/emails/envoi'
import { stockageMemoire, type StockageJson } from '@/lib/stockage'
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

const deps = () => ({
  depot,
  limites,
  expediteur: { envoyer: async (m: Message) => void envoyes.push(m) },
  supprimerPhotos,
  listerPhotosDevis: async () => photosDevis,
  maintenant,
  emailSurveillance: 'antonino@example.be',
})

beforeEach(() => {
  depot = depotDemandes(stockageMemoire())
  limites = stockageMemoire()
  envoyes = []
  supprimerPhotos = vi.fn(async () => undefined)
  photosDevis = []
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

    expect(r).toEqual({ effacees: 2, demandesDuMois: 1, photosOrphelines: 0, emailsEnAttente: 0 })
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
