import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Expediteur, Message } from '@/lib/emails/envoi'
import { stockageMemoire } from '@/lib/stockage'
import { depotDemandes, type DepotDemandes } from './depot'
import { relancerEmails } from './relance'
import type { DemandeRappel } from './types'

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

let depot: DepotDemandes
let envoyes: Message[]
const expediteur: Expediteur = { envoyer: async (m) => void envoyes.push(m) }
const deps = (e: Expediteur = expediteur) => ({
  depot,
  expediteur: e,
  emailSalvatore: 'salvatore@example.be',
  liensPhotos: (ids: string[]) => ids,
})

beforeEach(() => {
  depot = depotDemandes(stockageMemoire())
  envoyes = []
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
})

describe('relancerEmails', () => {
  it("renvoie à Salvatore l'e-mail resté en attente, puis retire la marque", async () => {
    await depot.enregistrer({ ...rappel, emailEnAttente: true })
    await depot.enregistrer({ ...rappel, id: 'deja-envoyee' })
    expect(await relancerEmails(deps())).toEqual({ relancees: 1, enEchec: 0 })
    expect(envoyes.map((m) => m.a)).toEqual(['salvatore@example.be'])
    expect(await depot.lire(rappel.id)).not.toHaveProperty('emailEnAttente')
  })

  it('garde la marque quand Brevo refuse encore', async () => {
    await depot.enregistrer({ ...rappel, emailEnAttente: true })
    const enPanne: Expediteur = { envoyer: async () => Promise.reject(new Error('503')) }
    expect(await relancerEmails(deps(enPanne))).toEqual({ relancees: 0, enEchec: 1 })
    expect(await depot.lire(rappel.id)).toMatchObject({ emailEnAttente: true })
  })
})
