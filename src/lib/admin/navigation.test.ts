import { describe, expect, it } from 'vitest'
import { rubriqueActive } from './navigation'

describe('rubriqueActive', () => {
  it.each([
    ['/admin', null, 'menu'],
    ['/admin/ajouter', null, 'ajouter'],
    ['/admin/coordonnees', 'contact', 'coordonnees'],
    ['/admin/corbeille', null, 'corbeille'],
    ['/admin/site/accueil', null, 'accueil'],
    ['/admin/site/services', null, 'services'],
    ['/admin/site/services/toiture', null, 'services/toiture'],
    ['/admin/site/realisations', null, 'realisations'],
    ['/admin/site/contact', null, 'contact'],
  ])('%s : sa propre rubrique', (chemin, retour, attendu) => {
    expect(rubriqueActive(chemin, retour)).toBe(attendu)
  })

  it.each([
    ['/admin/photos/toiture', 'services/toiture', 'services/toiture'],
    ['/admin/photos/toiture/remplacer', 'accueil', 'accueil'],
    ['/admin/realisations/pose-de-tuiles', 'services/toiture', 'services/toiture'],
  ])('%s, ouverte depuis %s : la page d’où l’on vient', (chemin, retour, attendu) => {
    expect(rubriqueActive(chemin, retour)).toBe(attendu)
  })

  it('une fiche sans provenance, ou avec une provenance inventée : la page qui montre la photo', () => {
    expect(rubriqueActive('/admin/photos/contact', null)).toBe('contact')
    expect(rubriqueActive('/admin/photos/contact', '//ailleurs.example')).toBe('contact')
    expect(rubriqueActive('/admin/realisations/pose-de-tuiles', null)).toBe('realisations')
    expect(rubriqueActive('/admin/realisations/pose-de-tuiles', 'menu')).toBe('realisations')
  })

  it('une adresse inconnue n’allume rien', () => {
    for (const chemin of ['/admin/site/services/inconnu', '/admin/site/inconnu', '/admin/photos/inconnue', '/admin/autre', '/admin/photos/toString']) {
      expect(rubriqueActive(chemin, null)).toBeNull()
    }
  })
})
