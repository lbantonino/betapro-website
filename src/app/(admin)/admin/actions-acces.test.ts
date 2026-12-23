import { beforeEach, describe, expect, it, vi } from 'vitest'

const etat = vi.hoisted(() => ({
  fermerSession: vi.fn(),
  couperTout: vi.fn(),
  rouvrirAcces: vi.fn(),
  effacerCookie: vi.fn(async () => undefined),
  sessionCourante: vi.fn(),
  redirect: vi.fn((chemin: string): never => {
    throw new Error(`REDIRECT:${chemin}`)
  }),
}))

vi.mock('next/headers', () => ({ headers: async () => new Headers() }))
vi.mock('next/navigation', () => ({ redirect: etat.redirect }))
vi.mock('@/lib/admin/acces', () => ({
  couperDepuisLien: vi.fn(),
  couperTout: etat.couperTout,
  demanderLien: vi.fn(),
  fermerSession: etat.fermerSession,
  ouvrirSession: vi.fn(),
  rouvrirAcces: etat.rouvrirAcces,
}))
vi.mock('@/lib/admin/serveur', () => ({
  dependancesAcces: () => ({}),
  effacerCookie: etat.effacerCookie,
  lireCookie: async () => 'cookie',
  poserCookie: vi.fn(),
  sessionCourante: etat.sessionCourante,
}))
vi.mock('@/lib/requete', () => ({ ipClient: async () => null }))

import { couperToutAction, deconnecterAction, rouvrirAccesAction } from './actions-acces'

const DEV = { personne: { email: 'd@x.be', prenom: 'A', role: 'developpeur' }, creeeLe: '', expireLe: '' }

beforeEach(() => {
  vi.clearAllMocks()
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
})

describe('deconnecterAction', () => {
  it('efface le cookie même quand la session ne peut pas être fermée, puis redirige', async () => {
    etat.fermerSession.mockRejectedValueOnce(new Error('magasin en panne'))
    await expect(deconnecterAction()).rejects.toThrow('REDIRECT:/admin/connexion')
    expect(etat.effacerCookie).toHaveBeenCalledTimes(1)
  })
})

describe('couperToutAction', () => {
  it('rend erreur_technique quand la lecture de la session plante', async () => {
    etat.sessionCourante.mockRejectedValueOnce(new Error('magasin en panne'))
    expect(await couperToutAction()).toEqual({ etat: 'erreur_technique' })
  })

  it('rend session_expiree sans rien couper quand il n’y a pas de session', async () => {
    etat.sessionCourante.mockResolvedValueOnce(null)
    expect(await couperToutAction()).toEqual({ etat: 'session_expiree' })
    expect(etat.couperTout).not.toHaveBeenCalled()
  })

  it('coupe, efface le cookie et redirige quand tout va bien', async () => {
    etat.sessionCourante.mockResolvedValueOnce(DEV)
    await expect(couperToutAction()).rejects.toThrow('REDIRECT:/admin/connexion')
    expect(etat.couperTout).toHaveBeenCalled()
    expect(etat.effacerCookie).toHaveBeenCalled()
  })
})

describe('rouvrirAccesAction', () => {
  it('rend erreur_technique quand la lecture de la session plante', async () => {
    etat.sessionCourante.mockRejectedValueOnce(new Error('magasin en panne'))
    expect(await rouvrirAccesAction()).toEqual({ etat: 'erreur_technique' })
  })

  it('refuse le client', async () => {
    etat.sessionCourante.mockResolvedValueOnce({ ...DEV, personne: { ...DEV.personne, role: 'client' } })
    expect(await rouvrirAccesAction()).toEqual({ etat: 'interdit' })
    expect(etat.rouvrirAcces).not.toHaveBeenCalled()
  })
})
