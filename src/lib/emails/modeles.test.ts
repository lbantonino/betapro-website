import { describe, expect, it } from 'vitest'
import { devisFr, rappelFr, rappelNl } from './essai'
import {
  echapperHtml,
  emailConfirmationClient,
  emailNouvelleDemande,
  emailSurveillance,
  lienWhatsAppVers,
  messageWhatsAppClient,
} from './modeles'

describe('echapperHtml', () => {
  it('neutralise le HTML', () => {
    expect(echapperHtml('<b>Jean</b> & fils "x"')).toBe('&lt;b&gt;Jean&lt;/b&gt; &amp; fils &quot;x&quot;')
  })
})

describe('emailNouvelleDemande', () => {
  it('échappe le texte du client et garde le sujet en texte brut', () => {
    const r = { ...rappelFr, nom: '<b>Jean</b> & fils 🏠' }
    const m = emailNouvelleDemande(r, 'salvatore@example.be', [])
    expect(m.a).toBe('salvatore@example.be')
    expect(m.html).toContain('&lt;b&gt;Jean&lt;/b&gt; &amp; fils 🏠')
    expect(m.html).not.toContain('<b>Jean')
    expect(m.html).toContain('href="tel:+32470123456"')
    expect(m.html).toContain('https://wa.me/32470123456?text=')
    expect(m.sujet).toBe('Rappel demandé : <b>Jean</b> & fils 🏠, mardi 22 décembre (soir)')
    expect(m.texte).toContain('+32470123456')
  })

  it("répond à l'adresse du client quand il en a donné une", () => {
    expect(emailNouvelleDemande(rappelFr, 's@x.be', []).repondreA).toBeUndefined()
    expect(emailNouvelleDemande({ ...rappelFr, email: 'jean@example.be' }, 's@x.be', []).repondreA).toBe(
      'jean@example.be',
    )
  })

  it('présente une demande de devis avec ses photos', () => {
    const m = emailNouvelleDemande(devisFr, 's@x.be', ['https://res.cloudinary.com/x/photo-1'])
    expect(m.sujet).toBe('Demande de devis : Marie, Anderlecht')
    expect(m.html).toContain('Toiture')
    expect(m.html).toContain('Autre')
    expect(m.html).toContain('href="https://res.cloudinary.com/x/photo-1"')
    expect(m.repondreA).toBe('marie@example.be')
  })
})

describe('emailConfirmationClient', () => {
  it("n'existe pas sans e-mail", () => {
    expect(emailConfirmationClient({ ...rappelFr, email: undefined })).toBeNull()
  })

  it('parle la langue du client', () => {
    const fr = emailConfirmationClient({ ...rappelFr, email: 'jean@example.be' })!
    expect(fr.a).toBe('jean@example.be')
    expect(fr.sujet).toBe('Votre demande de rappel chez BetaPro')
    expect(fr.texte).toContain(
      "BetaPro a bien reçu votre demande. Nous vous rappelons mardi 22 décembre, soir, ou vous confirmons l'heure exacte.",
    )
    expect(fr.texte).toContain("L'équipe BetaPro")
    expect(fr.texte + fr.html).not.toContain('Salvatore')
    const devis = emailConfirmationClient(devisFr)!
    expect(devis.texte + devis.html).not.toContain('Salvatore')
    const nl = emailConfirmationClient({ ...rappelNl, email: 'an@example.be' })!
    expect(nl.sujet).toBe('Uw terugbelverzoek bij BetaPro')
    expect(nl.texte).toContain('op dinsdag 22 december, avond')
    expect(nl.texte + nl.html).not.toContain('Salvatore')
    expect(emailConfirmationClient(devisFr)!.sujet).toBe('Votre demande de devis chez BetaPro')
    expect(emailConfirmationClient({ ...devisFr, langue: 'nl' })!.sujet).toBe('Uw offerteaanvraag bij BetaPro')
  })

  it('échappe le nom du client', () => {
    const m = emailConfirmationClient({ ...rappelFr, nom: '<i>x</i>', email: 'a@b.be' })!
    expect(m.html).not.toContain('<i>x</i>')
  })
})

describe('WhatsApp', () => {
  it('prépare le message dans la langue du client', () => {
    expect(messageWhatsAppClient(rappelFr)).toBe(
      'Bonjour Jean, ici BetaPro, suite à votre demande sur notre site.',
    )
    expect(messageWhatsAppClient(rappelNl)).toBe(
      'Goeiedag Jean, hier BetaPro, naar aanleiding van uw aanvraag op onze website.',
    )
    expect(lienWhatsAppVers('+32470123456', 'a b')).toBe('https://wa.me/32470123456?text=a%20b')
  })
})

describe('emailSurveillance', () => {
  it('résume le mois', () => {
    const m = emailSurveillance('antonino@example.be', {
      mois: '2026-12',
      demandes: 7,
      rappels: 5,
      devis: 2,
      effacees: 1,
    })
    expect(m.a).toBe('antonino@example.be')
    expect(m.sujet).toBe('BetaPro : site en ligne, 7 demandes ce mois-ci')
    expect(m.texte).toContain('5 rappels')
    expect(m.texte).not.toContain('photo')
  })

  it("compte les photos effacées par l'entretien de l'admin", () => {
    const stats = { mois: '2026-12', demandes: 0, rappels: 0, devis: 0, effacees: 0 }
    expect(emailSurveillance('a@x.be', { ...stats, photosEffacees: 1 }).texte).toContain('1 photo de l\'admin effacée')
    expect(emailSurveillance('a@x.be', { ...stats, photosEffacees: 3 }).texte).toContain('3 photos de l\'admin effacées')
  })
})
