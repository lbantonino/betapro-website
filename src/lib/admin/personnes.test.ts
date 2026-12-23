import { describe, expect, it } from 'vitest'
import { normaliserEmail, personnesAutorisees, trouverPersonne } from './personnes'

const env = {
  ADMIN_CLIENT_EMAIL: ' Betaprosrl@Hotmail.com ',
  ADMIN_CLIENT_PRENOM: 'Salvatore',
  ADMIN_DEV_EMAIL: 'dev@example.be',
  ADMIN_DEV_PRENOM: 'Antonino',
}

describe('personnesAutorisees', () => {
  it('lit le client et le développeur, adresses normalisées', () => {
    expect(personnesAutorisees(env)).toEqual([
      { email: 'betaprosrl@hotmail.com', prenom: 'Salvatore', role: 'client' },
      { email: 'dev@example.be', prenom: 'Antonino', role: 'developpeur' },
    ])
  })

  it('ignore une personne sans adresse ou sans prénom', () => {
    expect(personnesAutorisees({ ADMIN_DEV_EMAIL: 'dev@example.be', ADMIN_DEV_PRENOM: 'Antonino' })).toHaveLength(1)
    expect(personnesAutorisees({ ...env, ADMIN_CLIENT_PRENOM: '  ' })).toHaveLength(1)
    expect(personnesAutorisees({})).toEqual([])
  })
})

describe('trouverPersonne', () => {
  it('reconnaît une adresse tapée à la main', () => {
    expect(trouverPersonne('  BETAPROSRL@hotmail.com', personnesAutorisees(env))?.role).toBe('client')
  })

  it('rend null pour une adresse inconnue', () => {
    expect(trouverPersonne('autre@example.be', personnesAutorisees(env))).toBeNull()
  })
})

describe('normaliserEmail', () => {
  it('passe en minuscules et retire les espaces autour', () => {
    expect(normaliserEmail(' A@B.be ')).toBe('a@b.be')
  })
})
