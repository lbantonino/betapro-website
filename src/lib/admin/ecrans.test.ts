import { describe, expect, it } from 'vitest'
import { IMAGES, type CleImage } from '@/content/images'
import { aussiSur, cibleDeVers, clesDeLEcran, ecranPrincipal, LIEUX, lireVers, ouEst, retourVers } from './ecrans'

describe('aussiSur', () => {
  it('regroupe les pages de service vues depuis un service', () => {
    expect(aussiSur('rappel', 'services/toiture')).toBe('Aussi sur : accueil, contact, les 7 autres services')
  })

  it('regroupe les pages de service vues depuis l’accueil', () => {
    expect(aussiSur('rappel', 'accueil')).toBe('Aussi sur : contact, les 8 pages de service')
  })

  it('la photo d’un métier vue depuis sa page', () => {
    expect(aussiSur('toiture', 'services/toiture')).toBe(
      'Aussi sur : tuile de l’accueil, carte « Un seul service » de l’accueil, menu du site, page Services',
    )
  })

  it('la photo d’un métier vue depuis l’accueil', () => {
    expect(aussiSur('toiture', 'accueil')).toBe('Aussi sur : menu du site, page Services, haut de la page Toiture')
  })

  it('la rénovation complète vue depuis l’accueil', () => {
    expect(aussiSur('renovationComplete', 'accueil')).toBe(
      'Aussi sur : menu du site, page Services, haut de la page Rénovation complète',
    )
  })

  it('garde les endroits hors de l’admin et retire ceux de l’écran courant', () => {
    expect(aussiSur('heros', 'accueil')).toBe('Aussi sur : aperçu quand on partage le site')
    expect(aussiSur('services', 'services')).toBe('Aussi sur : carte « Construire » de l’accueil')
  })

  it('rien quand la photo n’est nulle part ailleurs', () => {
    expect(aussiSur('realisations', 'realisations')).toBeNull()
  })
})

describe('ouEst', () => {
  it('décrit tous les endroits, en commençant par une majuscule', () => {
    expect(ouEst('rappel')).toBe('Accueil, contact, les 8 pages de service')
    expect(ouEst('toiture')).toBe(
      'Tuile de l’accueil, carte « Un seul service » de l’accueil, menu du site, page Services, haut de la page Toiture',
    )
  })
})

describe('clesDeLEcran', () => {
  it('compte 13 photos distinctes sur l’accueil', () => {
    const cles = clesDeLEcran('accueil')
    expect(cles).toHaveLength(13)
    expect(new Set(cles).size).toBe(13)
  })

  it('2 photos sur Contact, 2 sur la page d’un service', () => {
    expect(clesDeLEcran('contact')).toEqual(['contact', 'rappel'])
    expect([...clesDeLEcran('services/toiture')].sort()).toEqual(['rappel', 'toiture'])
  })
})

describe('ecranPrincipal', () => {
  it('est le premier écran de la liste des endroits', () => {
    expect(ecranPrincipal('toiture')).toBe('accueil')
    expect(ecranPrincipal('realisations')).toBe('realisations')
  })

  it('chaque photo a au moins un endroit dans l’admin', () => {
    for (const cle of Object.keys(IMAGES) as CleImage[]) {
      expect(LIEUX[cle].some((l) => l.ecran !== null), cle).toBe(true)
    }
  })
})

describe('retourVers', () => {
  it('un écran de service connu', () => {
    expect(retourVers('services/toiture', 'menu')).toEqual({
      cible: 'services/toiture',
      href: '/admin/site/services/toiture',
      libelle: 'Toiture',
    })
  })

  it('le menu', () => {
    expect(retourVers('menu', 'accueil')).toEqual({ cible: 'menu', href: '/admin', libelle: 'Menu' })
  })

  it.each([['../'], ['https://exemple.com'], ['services/inconnu'], [['accueil']], [''], [undefined]])(
    'une valeur trafiquée (%j) donne le retour par défaut',
    (x) => {
      expect(retourVers(x, 'realisations')).toEqual({ cible: 'realisations', href: '/admin/site/realisations', libelle: 'Réalisations' })
    },
  )
})

describe('lireVers', () => {
  it('la galerie', () => {
    expect(lireVers('galerie', undefined)).toEqual({ liste: 'galerie' })
  })

  it('la page d’un service connu', () => {
    expect(lireVers('service', 'toiture')).toEqual({ liste: 'service', metier: 'toiture' })
  })

  it.each([
    ['service', 'inconnu'],
    ['service', undefined],
    ['n-importe-quoi', 'toiture'],
    [['galerie'], undefined],
    [undefined, undefined],
  ])('rien de reconnu (%j, %j) donne null', (vers, metier) => {
    expect(lireVers(vers, metier)).toBeNull()
  })
})

describe('cibleDeVers', () => {
  it('galerie, service, rien', () => {
    expect(cibleDeVers({ liste: 'galerie' })).toBe('realisations')
    expect(cibleDeVers({ liste: 'service', metier: 'toiture' })).toBe('services/toiture')
    expect(cibleDeVers(null)).toBe('menu')
  })
})
