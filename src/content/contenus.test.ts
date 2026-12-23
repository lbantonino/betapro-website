import { describe, expect, it } from 'vitest'
import { LANGUES } from '@/lib/i18n'
import {
  adressePostale,
  COORDONNEES_PAR_DEFAUT,
  ENTREPRISE,
  lienEmail,
  lienItineraire,
  lienTelephone,
  lienWhatsApp,
  telephoneAffiche,
  type Coordonnees,
} from './entreprise'
import { IMAGES } from './images'
import { textesLegaux } from './legal'
import { METIERS, METIERS_TUILES, metierParId } from './metiers'
import { TEXTES } from './textes'

/* Parcourt un objet et renvoie le chemin de chaque chaîne vide, et de
   chaque liste vide, pour repérer un texte oublié dans une langue. */
function textesVides(valeur: unknown, chemin = ''): string[] {
  if (typeof valeur === 'string') return valeur.trim() === '' ? [chemin] : []
  if (Array.isArray(valeur)) {
    if (valeur.length === 0) return [chemin]
    return valeur.flatMap((v, i) => textesVides(v, `${chemin}[${i}]`))
  }
  if (valeur && typeof valeur === 'object') {
    return Object.entries(valeur).flatMap(([cle, v]) => textesVides(v, chemin ? `${chemin}.${cle}` : cle))
  }
  return []
}

describe('métiers', () => {
  it('sont les 8 métiers, dans cet ordre', () => {
    expect(METIERS.map((m) => m.id)).toEqual([
      'gros-oeuvre',
      'toiture',
      'carrelage',
      'plomberie-chauffage',
      'electricite',
      'plafonnage-peinture-isolation',
      'construction-neuve',
      'renovation-complete',
    ])
  })

  it('ont une adresse unique dans chaque langue', () => {
    for (const l of LANGUES) expect(new Set(METIERS.map((m) => m.slug[l])).size).toBe(8)
  })

  it("laissent la rénovation complète hors des tuiles de l'accueil", () => {
    expect(METIERS_TUILES).toHaveLength(7)
    expect(METIERS_TUILES).not.toContain('renovation-complete')
  })

  it('ont un paragraphe qui explique le métier et 4 à 6 points compris dans chaque langue', () => {
    for (const m of METIERS) {
      for (const l of LANGUES) {
        expect(m.description[l].length).toBeGreaterThan(200)
        expect(m.description[l]).not.toBe(m.intro[l])
        expect(m.compris[l].length).toBeGreaterThanOrEqual(4)
        expect(m.compris[l].length).toBeLessThanOrEqual(6)
      }
    }
  })

  it("posent les questions fréquentes sur l'accueil seulement, 5 dans chaque langue", () => {
    for (const l of LANGUES) expect(TEXTES[l].accueil.questions.liste).toHaveLength(5)
    expect(TEXTES.fr.accueil.questions.liste.map((q) => q.question)).not.toContain(
      'Puis-je habiter la maison pendant les travaux ?',
    )
    expect(METIERS.some((m) => 'faq' in m)).toBe(false)
  })

  it('ont une image connue', () => {
    for (const m of METIERS) expect(IMAGES[m.image]).toBeDefined()
  })

  it('se retrouvent par leur id', () => {
    expect(metierParId('toiture').nom.nl).toBe('Dakwerken')
  })
})

describe('politique de confidentialité', () => {
  it("dit dans la section Cookies que l'espace d'administration dépose un cookie de session", () => {
    const cookies = (l: 'fr' | 'nl') =>
      textesLegaux('confidentialite', l, COORDONNEES_PAR_DEFAUT).find((s) => s.titre === 'Cookies')!.paragraphes.join(' ')
    expect(cookies('fr')).toContain("l'espace d'administration")
    expect(cookies('nl')).toContain('beheeromgeving')
  })
})

describe('textes', () => {
  it("n'ont aucun texte vide", () => {
    expect(textesVides(TEXTES)).toEqual([])
    expect(textesVides(METIERS)).toEqual([])
    expect(textesVides(IMAGES)).toEqual([])
  })
})

describe('textes', () => {
  it('parlent de BetaPro, jamais de Salvatore', () => {
    expect(JSON.stringify(TEXTES)).not.toContain('Salvatore')
    expect(JSON.stringify(METIERS)).not.toContain('Salvatore')
  })

  it('posent la phrase du héros sur deux lignes', () => {
    expect(TEXTES.fr.accueil.accroche).toEqual([
      'Construction et rénovation partout en Belgique.',
      'Tous les métiers du bâtiment, une seule équipe.',
    ])
    expect(TEXTES.nl.accueil.accroche).toHaveLength(2)
  })
})

describe('entreprise', () => {
  const c = COORDONNEES_PAR_DEFAUT
  const autres: Coordonnees = {
    telephoneE164: '+3221234567',
    whatsappE164: null,
    email: 'autre@exemple.be',
    adresse: 'Rue Haute 1',
    codePostal: '1000',
    commune: 'Bruxelles',
    horaires: { fr: 'Tous les jours', nl: 'Elke dag' },
  }

  it('porte les données connues', () => {
    expect(ENTREPRISE.bce).toBe('BE0734.976.621')
    expect(c.commune).toBe('Dilbeek')
  })

  it('donne les liens du téléphone, de WhatsApp et de l’e-mail de BetaPro', () => {
    expect(lienTelephone(c)).toBe('tel:+32477492422')
    expect(lienWhatsApp(c)).toBe('https://wa.me/32477492422')
    expect(lienEmail(c)).toBe('mailto:betaprosrl@hotmail.com')
    expect(telephoneAffiche(c)).toBe('+32 477 49 24 22')
  })

  it('donne l’adresse complète du siège et l’itinéraire vers Google Maps', () => {
    expect(adressePostale(c)).toBe('Molenstraat 23, 1700 Dilbeek')
    expect(lienItineraire(c)).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=Molenstraat%2023%2C%201700%20Dilbeek%2C%20Belgique',
    )
  })

  it('suit les coordonnées passées, sans WhatsApp quand le numéro manque', () => {
    expect(lienTelephone(autres)).toBe('tel:+3221234567')
    expect(telephoneAffiche(autres)).toBe('+32 2 123 45 67')
    expect(lienWhatsApp(autres)).toBeNull()
    expect(lienWhatsApp(autres, 'a b')).toBeNull()
    expect(lienWhatsApp(c, 'a b')).toBe('https://wa.me/32477492422?text=a%20b')
    expect(adressePostale(autres)).toBe('Rue Haute 1, 1000 Bruxelles')
    expect(telephoneAffiche({ ...autres, telephoneE164: null })).toBe('')
  })
})

describe('textesLegaux', () => {
  it("reprend l'e-mail, le téléphone affiché et l'adresse passés", () => {
    const c: Coordonnees = {
      ...COORDONNEES_PAR_DEFAUT,
      email: 'autre@exemple.be',
      telephoneE164: '+3221234567',
      adresse: 'Rue Haute 1',
      codePostal: '1000',
      commune: 'Bruxelles',
    }
    const texte = JSON.stringify(textesLegaux('mentions', 'fr', c))
    expect(texte).toContain('autre@exemple.be')
    expect(texte).toContain('+32 2 123 45 67')
    expect(texte).toContain('Rue Haute 1, 1000 Bruxelles')
    expect(JSON.stringify(textesLegaux('confidentialite', 'nl', c))).toContain('autre@exemple.be')
  })
})
