import { describe, expect, it } from 'vitest'
import { partiesBruxelles } from '@/lib/temps'
import { joursFeriesBelges, joursProposes, libelleJour, momentsProposes } from './jours'

describe('joursFeriesBelges', () => {
  it('donne les 10 jours fériés légaux de 2027', () => {
    const f = joursFeriesBelges(2027)
    expect(f).toHaveLength(10)
    expect(f).toEqual(
      expect.arrayContaining([
        '2027-01-01',
        '2027-03-29',
        '2027-05-01',
        '2027-05-06',
        '2027-05-17',
        '2027-07-21',
        '2027-08-15',
        '2027-11-01',
        '2027-11-11',
        '2027-12-25',
      ]),
    )
  })
})

describe('joursProposes', () => {
  it('saute les week-ends, Noël et le 1er janvier', () => {
    expect(joursProposes(new Date('2026-12-21T09:00:00+01:00'))).toEqual([
      '2026-12-21',
      '2026-12-22',
      '2026-12-23',
      '2026-12-24',
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-04',
      '2027-01-05',
    ])
  })

  it("ne propose plus aujourd'hui après 18 h", () => {
    expect(joursProposes(new Date('2026-12-21T18:30:00+01:00'))[0]).toBe('2026-12-22')
  })

  it('commence le lundi quand on est vendredi soir', () => {
    expect(joursProposes(new Date('2026-12-18T19:00:00+01:00'))[0]).toBe('2026-12-21')
  })

  it('saute les absences, bornes comprises', () => {
    const jours = joursProposes(new Date('2026-12-21T09:00:00+01:00'), [{ du: '2026-12-28', au: '2026-12-31' }])
    expect(jours).not.toContain('2026-12-28')
    expect(jours).not.toContain('2026-12-29')
    expect(jours).not.toContain('2026-12-31')
    expect(jours).toHaveLength(10)
  })
})

describe('momentsProposes', () => {
  it("ne garde aujourd'hui que les moments à venir", () => {
    expect(momentsProposes('2026-12-21', new Date('2026-12-21T13:00:00+01:00'))).toEqual(['apres-midi', 'soir'])
  })

  it('propose tous les moments les autres jours', () => {
    expect(momentsProposes('2026-12-22', new Date('2026-12-21T13:00:00+01:00'))).toEqual([
      'matin',
      'midi',
      'apres-midi',
      'soir',
    ])
  })

  it("suit l'heure d'été de Bruxelles", () => {
    // le 29/03/2027 à 16 h 30 UTC, il est 18 h 30 à Bruxelles
    expect(momentsProposes('2027-03-29', new Date('2027-03-29T16:30:00Z'))).toEqual([])
  })

  it("ne propose rien pour un jour passé", () => {
    expect(momentsProposes('2026-12-20', new Date('2026-12-21T09:00:00+01:00'))).toEqual([])
  })
})

describe('libelleJour', () => {
  it('écrit le jour en toutes lettres', () => {
    expect(libelleJour('2026-12-21', 'fr')).toBe('Lundi 21 décembre')
    expect(libelleJour('2026-12-21', 'nl')).toBe('Maandag 21 december')
    expect(libelleJour('2026-12-22', 'fr', false)).toBe('mardi 22 décembre')
  })
})

describe('partiesBruxelles', () => {
  it("donne la date et l'heure de Bruxelles", () => {
    expect(partiesBruxelles(new Date('2026-12-31T23:30:00Z'))).toEqual({
      date: '2027-01-01',
      heure: 0,
      minute: 30,
      jourSemaine: 5,
    })
  })
})
