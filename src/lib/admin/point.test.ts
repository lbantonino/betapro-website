import { describe, expect, it } from 'vitest'
import { deplacerPoint, lirePoint, pointDepuisClic, POINT_PAR_DEFAUT } from './point'

const zone = { left: 0, top: 0, width: 200, height: 100 }

describe('pointDepuisClic', () => {
  it('donne le milieu au centre de la photo', () => {
    expect(pointDepuisClic(zone, 100, 50)).toBe('50% 50%')
  })

  it('arrondit', () => {
    expect(pointDepuisClic({ left: 0, top: 0, width: 300, height: 300 }, 138, 156)).toBe('46% 52%')
  })

  it('borne entre 0 et 100, hors de la photo', () => {
    expect(pointDepuisClic(zone, -5, 130)).toBe('0% 100%')
    expect(pointDepuisClic(zone, 999, -10)).toBe('100% 0%')
  })

  it('tient compte de la place de la photo dans la page', () => {
    expect(pointDepuisClic({ left: 40, top: 10, width: 200, height: 100 }, 140, 60)).toBe('50% 50%')
  })

  it('garde le milieu si la photo n’a pas encore de taille', () => {
    expect(pointDepuisClic({ left: 0, top: 0, width: 0, height: 0 }, 10, 10)).toBe(POINT_PAR_DEFAUT)
  })
})

describe('lirePoint et deplacerPoint', () => {
  it('lit « x% y% »', () => {
    expect(lirePoint('46% 52%')).toEqual({ x: 46, y: 52 })
  })

  it('un texte invalide redonne le milieu', () => {
    expect(lirePoint('n’importe quoi')).toEqual({ x: 50, y: 50 })
  })

  it('déplace par pas et reste dans la photo', () => {
    expect(deplacerPoint('50% 50%', 5, 0)).toBe('55% 50%')
    expect(deplacerPoint('2% 98%', -5, 5)).toBe('0% 100%')
  })
})
