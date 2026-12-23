import { describe, expect, it } from 'vitest'
import { emailAlerteConnexion, emailAlerteQuota, emailLienConnexion } from './emails'

describe('emailLienConnexion', () => {
  it('porte le lien dans le bouton et dans la version texte', () => {
    const m = emailLienConnexion('s@example.be', 'Salvatore', 'https://betapro.be/admin/lien#abc', new Date('2026-12-18T13:32:00Z'))
    expect(m.a).toBe('s@example.be')
    /* L'heure (de Bruxelles) rend chaque sujet unique : Gmail et Outlook ne
       regroupent plus les e-mails et ne masquent plus le bouton. */
    expect(m.sujet).toBe('Votre lien de connexion à l’admin BetaPro (14:32)')
    expect(m.texte).toContain('https://betapro.be/admin/lien#abc')
    expect(m.texte).toContain('15 minutes')
    expect(m.html).toContain('href="https://betapro.be/admin/lien#abc"')
  })

  it('échappe le prénom dans le HTML', () => {
    const m = emailLienConnexion('s@example.be', '<i>Sal</i>', 'https://betapro.be/x', new Date('2026-12-18T13:32:00Z'))
    expect(m.html).not.toContain('<i>Sal</i>')
    expect(m.html).toContain('&lt;i&gt;Sal&lt;/i&gt;')
  })
})

describe('emailAlerteConnexion', () => {
  const alerte = emailAlerteConnexion('dev@example.be', {
    prenom: '<b>Salvatore</b>',
    adresse: 'salvatore<x>@example.be',
    quand: new Date('2026-12-18T13:32:00Z'),
    appareil: 'Safari sur <iPhone>',
    lienCouper: 'https://betapro.be/admin/couper#xyz',
  })

  it('garde le sujet en texte brut et échappe le HTML', () => {
    expect(alerte.a).toBe('dev@example.be')
    expect(alerte.sujet).toBe('Connexion à l’admin BetaPro : salvatore<x>@example.be (14:32)')
    expect(alerte.html).not.toContain('<b>Salvatore</b>')
    expect(alerte.html).not.toContain('salvatore<x>')
    expect(alerte.html).not.toContain('<iPhone>')
    expect(alerte.html).toContain('href="https://betapro.be/admin/couper#xyz"')
  })

  it('dit qui s’est connecté, et avec quelle adresse e-mail', () => {
    expect(alerte.texte).toContain('<b>Salvatore</b> vient de se connecter')
    expect(alerte.texte).toContain('Adresse e-mail : salvatore<x>@example.be')
  })

  it('donne l’heure de Bruxelles, l’appareil et la durée du lien', () => {
    expect(alerte.texte).toContain('14:32')
    expect(alerte.texte).toContain('Safari sur <iPhone>')
    expect(alerte.texte).toContain('7 jours')
    expect(alerte.texte).toContain('https://betapro.be/admin/couper#xyz')
  })
})

describe('emailAlerteQuota', () => {
  it('annonce le pourcentage utilisé', () => {
    const m = emailAlerteQuota('dev@example.be', { utilises: 900_000, limite: 1_000_000 })
    expect(m.texte).toContain('90 %')
    expect(m.texte).toContain('900')
    expect(m.sujet).toContain('DeepL')
  })
})
