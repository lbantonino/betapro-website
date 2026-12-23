import { describe, expect, it, vi } from 'vitest'
import type { Session } from './acces'
import { avecSession } from './garde'

const SESSION: Session = {
  personne: { email: 'a@b.be', prenom: 'Salvatore', role: 'client' },
  creeeLe: '2026-12-01T10:00:00.000Z',
  expireLe: '2026-12-31T10:00:00.000Z',
}

describe('avecSession', () => {
  it("répond session_expiree sans rien exécuter quand il n'y a pas de session", async () => {
    const faire = vi.fn(async () => 'fait')
    const r = await avecSession(async () => null, faire)
    expect(r).toEqual({ etat: 'session_expiree' })
    expect(faire).not.toHaveBeenCalled()
  })

  it("rend le résultat de l'action quand la session est valable", async () => {
    const faire = vi.fn(async (s: Session) => ({ etat: 'ok', prenom: s.personne.prenom }))
    const r = await avecSession(async () => SESSION, faire)
    expect(r).toEqual({ etat: 'ok', prenom: 'Salvatore' })
    expect(faire).toHaveBeenCalledWith(SESSION)
  })
})
