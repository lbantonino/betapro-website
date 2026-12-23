import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { limiteur, plafondDuJour } from '@/lib/anti-spam/limiteur'
import type { Expediteur, Message } from '@/lib/emails/envoi'
import { stockageMemoire } from '@/lib/stockage'
import { depotDemandes } from './depot'
import { traiterDemandeDevis, traiterDemandeRappel, type Dependances } from './traiter'

const ip = '1.2.3.4'
let envoyes: Message[]
let deps: Dependances

const entreeValide = {
  id: '3f9c2b1e-8a7d-4c6b-9e5f-1a2b3c4d5e6f',
  langue: 'fr',
  jour: '2026-12-22',
  moment: 'soir',
  nom: 'Jean',
  telephone: '0470 12 34 56',
  email: 'client@example.be',
  'cf-turnstile-response': 'jeton',
}

const devisValide = {
  id: '7a1d3c5e-2b4f-4a6c-8d9e-0f1a2b3c4d5e',
  langue: 'fr',
  nom: 'Marie',
  telephone: '0470 12 34 56',
  email: 'marie@example.be',
  commune: 'Anderlecht',
  travaux: ['toiture'],
  description: 'Refaire la toiture',
  photos: ['betapro/demandes/7a1d3c5e-2b4f-4a6c-8d9e-0f1a2b3c4d5e/abc'],
  'cf-turnstile-response': 'jeton',
}

beforeEach(() => {
  envoyes = []
  const expediteur: Expediteur = {
    async envoyer(m) {
      envoyes.push(m)
    },
  }
  deps = {
    depot: depotDemandes(stockageMemoire()),
    expediteur,
    limiteur: limiteur(stockageMemoire(), 'sel'),
    plafondAccuses: plafondDuJour(stockageMemoire(), 'accuses', 2),
    verifierJeton: async () => true,
    maintenant: () => new Date('2026-12-21T09:00:00+01:00'),
    emailSalvatore: 'salvatore@example.be',
    liensPhotos: (ids) => ids.map((i) => `https://photo.test/${i}`),
  }
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => vi.restoreAllMocks())

describe('traiterDemandeRappel', () => {
  it('enregistre la demande et prévient Salvatore puis le client', async () => {
    expect(await traiterDemandeRappel(entreeValide, ip, deps)).toEqual({ etat: 'succes' })
    expect(await deps.depot.lire(entreeValide.id)).toMatchObject({
      type: 'rappel',
      statut: 'nouvelle',
      telephone: '+32470123456',
      recueLe: '2026-12-21T08:00:00.000Z',
    })
    expect(envoyes.map((m) => m.a)).toEqual(['salvatore@example.be', 'client@example.be'])
  })

  it("n'envoie pas de confirmation sans e-mail du client", async () => {
    await traiterDemandeRappel({ ...entreeValide, email: '' }, ip, deps)
    expect(envoyes.map((m) => m.a)).toEqual(['salvatore@example.be'])
  })

  it('n’envoie plus d’accusé de réception passé le plafond du jour, mais prévient toujours Salvatore', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    for (let i = 1; i <= 3; i++) {
      const id = entreeValide.id.slice(0, -1) + i
      expect(await traiterDemandeRappel({ ...entreeValide, id, email: `client${i}@example.be` }, `9.9.9.${i}`, deps)).toEqual({ etat: 'succes' })
    }
    expect(envoyes.map((m) => m.a)).toEqual([
      'salvatore@example.be',
      'client1@example.be',
      'salvatore@example.be',
      'client2@example.be',
      'salvatore@example.be',
    ])
    expect(await deps.depot.lister()).toHaveLength(3)
  })

  it('réussit même quand le compteur des accusés de réception ne répond pas', async () => {
    deps.plafondAccuses = { autoriser: async () => Promise.reject(new Error('magasin en panne')) }
    expect(await traiterDemandeRappel(entreeValide, ip, deps)).toEqual({ etat: 'succes' })
    expect(envoyes.map((m) => m.a)).toEqual(['salvatore@example.be'])
  })

  it('fait semblant de réussir quand le champ piège est rempli', async () => {
    expect(await traiterDemandeRappel({ ...entreeValide, site_web: 'http://spam' }, ip, deps)).toEqual({
      etat: 'succes',
    })
    expect(await deps.depot.lister()).toHaveLength(0)
    expect(envoyes).toHaveLength(0)
  })

  it('refuse un jour ou un moment qui ne sont plus proposés', async () => {
    expect(await traiterDemandeRappel({ ...entreeValide, jour: '2026-12-25' }, ip, deps)).toEqual({
      etat: 'erreurs',
      erreurs: { jour: 'jour_indisponible' },
    })
    expect(await traiterDemandeRappel({ ...entreeValide, jour: '2026-12-21', moment: 'matin' }, ip, deps)).toEqual({
      etat: 'erreurs',
      erreurs: { moment: 'jour_indisponible' },
    })
  })

  it("refuse quand Turnstile n'est pas d'accord, sans rien enregistrer", async () => {
    expect(await traiterDemandeRappel(entreeValide, ip, { ...deps, verifierJeton: async () => false })).toEqual({
      etat: 'refuse',
      raison: 'anti_spam',
    })
    expect(await deps.depot.lister()).toHaveLength(0)
  })

  it('valide avant de consommer le jeton Turnstile', async () => {
    const verif = vi.fn(async () => true)
    await traiterDemandeRappel({ ...entreeValide, nom: '' }, ip, { ...deps, verifierJeton: verif })
    expect(verif).not.toHaveBeenCalled()
  })

  it("refuse la 6e demande de l'heure venant de la même adresse", async () => {
    for (let i = 0; i < 5; i++) {
      expect(await traiterDemandeRappel({ ...entreeValide, id: crypto.randomUUID() }, '9.9.9.9', deps)).toEqual({
        etat: 'succes',
      })
    }
    expect(await traiterDemandeRappel({ ...entreeValide, id: crypto.randomUUID() }, '9.9.9.9', deps)).toEqual({
      etat: 'refuse',
      raison: 'trop_de_demandes',
    })
  })

  it("n'enregistre et n'envoie qu'une fois un même envoi répété", async () => {
    await traiterDemandeRappel(entreeValide, ip, deps)
    await traiterDemandeRappel(entreeValide, ip, deps)
    expect(await deps.depot.lister()).toHaveLength(1)
    expect(envoyes.filter((m) => m.a === 'salvatore@example.be')).toHaveLength(1)
  })

  it('garde la demande et réussit quand Brevo est en panne', async () => {
    const enPanne: Expediteur = {
      envoyer: async () => {
        throw new Error('503')
      },
    }
    expect(await traiterDemandeRappel(entreeValide, ip, { ...deps, expediteur: enPanne })).toEqual({ etat: 'succes' })
    expect(await deps.depot.lire(entreeValide.id)).not.toBeNull()
    expect(console.error).toHaveBeenCalled()
  })

  it("marque la demande quand l'e-mail à Salvatore ne part pas, pour le renvoyer plus tard", async () => {
    const salvatoreInjoignable: Expediteur = {
      envoyer: async (m) => {
        if (m.a === 'salvatore@example.be') throw new Error('503')
        envoyes.push(m)
      },
    }
    await traiterDemandeRappel(entreeValide, ip, { ...deps, expediteur: salvatoreInjoignable })
    expect(await deps.depot.lire(entreeValide.id)).toMatchObject({ emailEnAttente: true })
    expect(envoyes.map((m) => m.a)).toEqual(['client@example.be'])
  })

  it("ne marque rien quand l'e-mail à Salvatore part", async () => {
    await traiterDemandeRappel(entreeValide, ip, deps)
    expect(await deps.depot.lire(entreeValide.id)).not.toHaveProperty('emailEnAttente')
  })

  it('répond « erreur technique » sans planter quand le stockage ne répond pas', async () => {
    const enPanne = { ...deps.depot, enregistrer: async () => Promise.reject(new Error('Blobs 503')) }
    expect(await traiterDemandeRappel(entreeValide, ip, { ...deps, depot: enPanne })).toEqual({
      etat: 'refuse',
      raison: 'erreur_technique',
    })
    expect(console.error).toHaveBeenCalled()
  })
})

describe('traiterDemandeDevis', () => {
  it('enregistre le devis et met les liens des photos dans le mail à Salvatore', async () => {
    expect(await traiterDemandeDevis(devisValide, ip, deps)).toEqual({ etat: 'succes' })
    expect(await deps.depot.lire(devisValide.id)).toMatchObject({ type: 'devis', statut: 'nouvelle' })
    expect(envoyes[0].a).toBe('salvatore@example.be')
    expect(envoyes[0].html).toContain('https://photo.test/betapro/demandes/')
    expect(envoyes[1].a).toBe('marie@example.be')
  })

  it('signale les champs fautifs', async () => {
    expect(await traiterDemandeDevis({ ...devisValide, commune: '' }, ip, deps)).toEqual({
      etat: 'erreurs',
      erreurs: { commune: 'requis' },
    })
  })
})
