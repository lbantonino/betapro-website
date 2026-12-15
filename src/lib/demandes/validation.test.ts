import { describe, expect, it } from 'vitest'
import { formDataEnObjet, validerDevis, validerRappel } from './validation'

const id = crypto.randomUUID()
const base = { id, langue: 'fr', jour: '2026-12-22', moment: 'soir', nom: ' Jean ', telephone: '0470123456' }
const devis = {
  id,
  langue: 'nl',
  nom: 'An',
  telephone: '0470123456',
  email: 'an@example.be',
  commune: 'Gent',
  travaux: ['toiture'],
  description: 'Dak',
  photos: [],
}

describe('validerRappel', () => {
  it('nettoie et normalise une demande valide', () => {
    expect(validerRappel(base)).toMatchObject({
      ok: true,
      donnees: { nom: 'Jean', telephone: '+32470123456', email: undefined },
    })
  })

  it('signale un téléphone invalide', () => {
    expect(validerRappel({ ...base, telephone: '12' })).toEqual({
      ok: false,
      erreurs: { telephone: 'telephone_invalide' },
    })
  })

  it('signale chaque champ fautif', () => {
    expect(validerRappel({ ...base, nom: '' })).toMatchObject({ ok: false, erreurs: { nom: 'requis' } })
    expect(validerRappel({ ...base, nom: '   ' })).toMatchObject({ ok: false, erreurs: { nom: 'requis' } })
    expect(validerRappel({ ...base, email: 'pas-un-email' })).toMatchObject({
      ok: false,
      erreurs: { email: 'email_invalide' },
    })
    expect(validerRappel({ ...base, moment: 'nuit' })).toMatchObject({
      ok: false,
      erreurs: { moment: 'choix_invalide' },
    })
    expect(validerRappel({ ...base, jour: '22/12/2026' })).toMatchObject({
      ok: false,
      erreurs: { jour: 'choix_invalide' },
    })
    expect(validerRappel({ ...base, message: 'x'.repeat(1001) })).toMatchObject({
      ok: false,
      erreurs: { message: 'trop_long' },
    })
    expect(validerRappel({ ...base, nom: 'x'.repeat(81) })).toMatchObject({
      ok: false,
      erreurs: { nom: 'trop_long' },
    })
    expect(validerRappel({ ...base, travaux: 'piscine' })).toMatchObject({
      ok: false,
      erreurs: { travaux: 'choix_invalide' },
    })
  })

  it('refuse un identifiant qui n’est pas un UUID', () => {
    expect(validerRappel({ ...base, id: '123' })).toMatchObject({ ok: false, erreurs: { id: 'choix_invalide' } })
  })

  it('garde les précisions facultatives', () => {
    expect(
      validerRappel({ ...base, email: ' jean@example.be ', travaux: 'autre', message: ' Une fuite ' }),
    ).toMatchObject({ ok: true, donnees: { email: 'jean@example.be', travaux: 'autre', message: 'Une fuite' } })
    expect(validerRappel({ ...base, travaux: '', message: '' })).toMatchObject({
      ok: true,
      donnees: { travaux: undefined, message: undefined },
    })
  })
})

describe('validerDevis', () => {
  it('accepte une demande complète', () => {
    expect(validerDevis(devis).ok).toBe(true)
  })

  it('demande au moins un type de travaux', () => {
    expect(validerDevis({ ...devis, travaux: [] })).toMatchObject({ ok: false, erreurs: { travaux: 'requis' } })
  })

  it("exige un e-mail pour un devis", () => {
    expect(validerDevis({ ...devis, email: '' })).toMatchObject({ ok: false, erreurs: { email: 'requis' } })
  })

  it('refuse des photos hors du dossier de la demande', () => {
    expect(validerDevis({ ...devis, photos: ['autre/dossier/x'] })).toMatchObject({
      ok: false,
      erreurs: { photos: 'choix_invalide' },
    })
  })

  it('refuse plus de 5 photos', () => {
    expect(validerDevis({ ...devis, photos: Array(6).fill(`betapro/demandes/${id}/p`) })).toMatchObject({
      ok: false,
      erreurs: { photos: 'trop_de_photos' },
    })
  })
})

describe('formDataEnObjet', () => {
  it('regroupe les champs multiples en liste', () => {
    const fd = new FormData()
    fd.append('nom', 'Jean')
    fd.append('travaux', 'toiture')
    fd.append('travaux', 'carrelage')
    expect(formDataEnObjet(fd, ['travaux', 'photos'])).toEqual({
      nom: 'Jean',
      travaux: ['toiture', 'carrelage'],
      photos: [],
    })
  })
})
