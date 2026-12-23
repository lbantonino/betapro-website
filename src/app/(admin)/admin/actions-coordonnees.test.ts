import { beforeEach, describe, expect, it, vi } from 'vitest'
import { COORDONNEES_PAR_DEFAUT } from '@/content/entreprise'
import { CLE_COORDONNEES } from '@/lib/coordonnees/magasin'
import { stockageMemoire, type StockageJson } from '@/lib/stockage'

/* L'action des coordonnées : sans session rien ne s'exécute, un argument mal
   formé n'écrit rien, un succès rafraîchit l'étiquette « coordonnees ». La
   logique (enregistrer.ts) est la vraie, sur un magasin en mémoire. */

const etat = vi.hoisted(() => ({ sessionCourante: vi.fn(), updateTag: vi.fn(), dependances: vi.fn() }))
vi.mock('next/cache', () => ({ updateTag: etat.updateTag }))
vi.mock('@/lib/admin/serveur', () => ({ sessionCourante: etat.sessionCourante }))
vi.mock('@/lib/admin/dependances', () => ({ dependancesCoordonnees: etat.dependances }))

import { enregistrerCoordonneesAction } from './actions-coordonnees'

const SESSION = { personne: { email: 'c@x.be', prenom: 'Salvatore', role: 'client' }, creeeLe: '', expireLe: '' }
const D = COORDONNEES_PAR_DEFAUT
const saisie = () => ({
  telephone: '0477 49 24 22',
  whatsappMemeNumero: true,
  whatsapp: '',
  email: 'contact@exemple.be',
  adresse: 'Molenstraat 23',
  codePostal: '1700',
  commune: 'Dilbeek',
  horairesFr: D.horaires.fr,
  horairesNl: D.horaires.nl,
})

let stockage: StockageJson
beforeEach(() => {
  vi.clearAllMocks()
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  stockage = stockageMemoire()
  vi.spyOn(stockage, 'ecrire')
  etat.dependances.mockImplementation(() => ({
    stockage,
    traduction: { traducteur: null, stockage, expediteur: { envoyer: async () => {} }, emailDeveloppeur: '' },
    maintenant: () => new Date('2026-12-21T10:00:00Z'),
  }))
  etat.sessionCourante.mockResolvedValue(SESSION)
})

describe('enregistrerCoordonneesAction', () => {
  it('sans session : « session_expiree », sans rien lire, écrire ni rafraîchir', async () => {
    etat.sessionCourante.mockResolvedValue(null)
    expect(await enregistrerCoordonneesAction(saisie())).toEqual({ etat: 'session_expiree' })
    expect(etat.dependances).not.toHaveBeenCalled()
    expect(stockage.ecrire).not.toHaveBeenCalled()
    expect(etat.updateTag).not.toHaveBeenCalled()
  })

  it('un argument mal formé : « erreur_technique », sans écriture', async () => {
    const mauvais: unknown[] = [null, 'x', { ...saisie(), en_plus: 1 }, { ...saisie(), telephone: 12 }, { ...saisie(), commune: 'x'.repeat(2001) }, { ...saisie(), whatsappMemeNumero: 'oui' }]
    for (const m of mauvais) {
      expect(await enregistrerCoordonneesAction(m as never)).toEqual({ etat: 'erreur_technique' })
    }
    expect(stockage.ecrire).not.toHaveBeenCalled()
    expect(etat.updateTag).not.toHaveBeenCalled()
  })

  it('un refus de validation est rendu tel quel, sans rafraîchir', async () => {
    expect(await enregistrerCoordonneesAction({ ...saisie(), telephone: '12' })).toEqual({ etat: 'refuse', raison: 'telephone_invalide' })
    expect(etat.updateTag).not.toHaveBeenCalled()
  })

  it('un succès écrit et rafraîchit « coordonnees »', async () => {
    expect(await enregistrerCoordonneesAction(saisie())).toEqual({ etat: 'ok' })
    expect(etat.updateTag.mock.calls).toEqual([['coordonnees']])
    expect(await stockage.lire(CLE_COORDONNEES)).toMatchObject({ telephoneE164: '+32477492422' })
  })

  it('une panne du magasin ne fait remonter aucune exception', async () => {
    vi.mocked(stockage.ecrire).mockRejectedValueOnce(new Error('secret interne'))
    expect(await enregistrerCoordonneesAction(saisie())).toEqual({ etat: 'erreur_technique' })
    expect(etat.updateTag).not.toHaveBeenCalled()
  })
})
