import { describe, expect, it } from 'vitest'
import { COORDONNEES_PAR_DEFAUT } from '@/content/entreprise'
import type { Traducteur } from '../admin/traduction'
import { stockageMemoire } from '../stockage'
import { enregistrerCoordonnees, type DependancesCoordonnees, type SaisieCoordonnees } from './enregistrer'
import { CLE_COORDONNEES, lireCoordonnees } from './magasin'

function monde(opts: { traducteur?: Traducteur | null; epuise?: boolean } = {}) {
  const stockage = stockageMemoire()
  const envoyes: string[][] = []
  const traducteur: Traducteur | null =
    opts.traducteur === undefined
      ? {
          async traduire(textes) {
            envoyes.push(textes)
            return { etat: 'ok', textes: textes.map((t) => `NL:${t}`) }
          },
          async usage() {
            return null
          },
        }
      : opts.traducteur
  const d: DependancesCoordonnees = {
    stockage,
    traduction: { traducteur, stockage, expediteur: { envoyer: async () => {} }, emailDeveloppeur: 'dev@example.com' },
    maintenant: () => new Date('2026-12-21T10:00:00Z'),
  }
  const epuiser = () => stockage.ecrire('traduction/etat', { epuise: true, alerte90: false })
  return { d, stockage, envoyes, epuiser }
}

const D = COORDONNEES_PAR_DEFAUT
const base = (extra: Partial<SaisieCoordonnees> = {}): SaisieCoordonnees => ({
  telephone: '0477 49 24 22',
  whatsappMemeNumero: true,
  whatsapp: '',
  email: 'contact@betapro.be',
  adresse: 'Molenstraat 23',
  codePostal: '1700',
  commune: 'Dilbeek',
  horairesFr: D.horaires.fr,
  horairesNl: D.horaires.nl,
  ...extra,
})

describe('enregistrerCoordonnees : refus', () => {
  const refuse = (raison: string) => ({ etat: 'refuse', raison })

  it('le téléphone est obligatoire et belge', async () => {
    for (const t of ['', '12', '+33 6 12 34 56 78', '470123456']) {
      const { d, stockage } = monde()
      expect(await enregistrerCoordonnees(base({ telephone: t }), d)).toEqual(refuse('telephone_invalide'))
      expect(await stockage.lire(CLE_COORDONNEES)).toBeNull()
    }
  })

  it('« Même numéro » recopie le téléphone, normalisé, dans WhatsApp', async () => {
    const { d, stockage } = monde()
    expect(await enregistrerCoordonnees(base({ whatsapp: 'ignoré' }), d)).toEqual({ etat: 'ok' })
    const c = await lireCoordonnees(stockage)
    expect(c).toMatchObject({ telephoneE164: '+32477492422', whatsappE164: '+32477492422' })
  })

  it('« Même numéro » décoché : WhatsApp vide donne aucun numéro', async () => {
    const { d, stockage } = monde()
    await enregistrerCoordonnees(base({ whatsappMemeNumero: false, whatsapp: '  ' }), d)
    expect((await lireCoordonnees(stockage))?.whatsappE164).toBeNull()
  })

  it('« Même numéro » décoché : un autre numéro belge est gardé, un invalide est refusé', async () => {
    const { d, stockage } = monde()
    await enregistrerCoordonnees(base({ whatsappMemeNumero: false, whatsapp: '0470 12 34 56' }), d)
    expect((await lireCoordonnees(stockage))?.whatsappE164).toBe('+32470123456')
    const autre = monde()
    expect(await enregistrerCoordonnees(base({ whatsappMemeNumero: false, whatsapp: '+33 6 12 34 56 78' }), autre.d)).toEqual(
      refuse('whatsapp_invalide'),
    )
    expect(await autre.stockage.lire(CLE_COORDONNEES)).toBeNull()
  })

  it('l’e-mail est obligatoire et doit être une adresse, sans écriture ni traduction sinon', async () => {
    for (const e of ['', '   ', 'abc', 'a@b', 'a b@c.be', '@c.be']) {
      const { d, stockage } = monde()
      expect(await enregistrerCoordonnees(base({ email: e }), d)).toEqual(refuse('email_invalide'))
      expect(await stockage.lire(CLE_COORDONNEES)).toBeNull()
    }
    const { d, stockage } = monde()
    expect(await enregistrerCoordonnees(base({ email: ' a@b.be ' }), d)).toEqual({ etat: 'ok' })
    expect((await lireCoordonnees(stockage))?.email).toBe('a@b.be')
  })

  it('le code postal belge a quatre chiffres, sans zéro au début', async () => {
    for (const cp of ['', '170', '17000', '0123', 'abcd', '17 00']) {
      expect(await enregistrerCoordonnees(base({ codePostal: cp }), monde().d)).toEqual(refuse('code_postal_invalide'))
    }
  })

  it('la commune et les horaires en français sont obligatoires, l’adresse est facultative', async () => {
    expect(await enregistrerCoordonnees(base({ commune: ' ' }), monde().d)).toEqual(refuse('texte_manquant'))
    expect(await enregistrerCoordonnees(base({ horairesFr: '' }), monde().d)).toEqual(refuse('texte_manquant'))
    const { d, stockage } = monde()
    expect(await enregistrerCoordonnees(base({ adresse: '' }), d)).toEqual({ etat: 'ok' })
    expect((await lireCoordonnees(stockage))?.adresse).toBe('')
  })

  it('120 caractères au plus par champ, après suppression des espaces autour', async () => {
    const long = 'x'.repeat(121)
    for (const extra of [{ adresse: long }, { commune: long }, { horairesFr: long }, { horairesNl: long }, { email: `${'a'.repeat(116)}@b.be` }]) {
      expect(await enregistrerCoordonnees(base(extra), monde().d)).toEqual(refuse('texte_trop_long'))
    }
    const juste = monde()
    expect(await enregistrerCoordonnees(base({ adresse: ` ${'x'.repeat(120)} ` }), juste.d)).toEqual({ etat: 'ok' })
    expect((await lireCoordonnees(juste.stockage))?.adresse).toBe('x'.repeat(120))
  })

  it('vérifie tout avant la moindre traduction ou écriture', async () => {
    const { d, stockage, envoyes } = monde()
    const r = await enregistrerCoordonnees(base({ horairesFr: 'Nouveaux horaires', horairesNl: D.horaires.nl, codePostal: 'x' }), d)
    expect(r).toEqual(refuse('code_postal_invalide'))
    expect(envoyes).toEqual([])
    expect(await stockage.lire(CLE_COORDONNEES)).toBeNull()
  })
})

describe('enregistrerCoordonnees : écriture et néerlandais des horaires', () => {
  it('écrit sous « coordonnees » avec la date, en retirant les espaces autour des textes', async () => {
    const { d, stockage } = monde()
    await enregistrerCoordonnees(base({ adresse: '  Rue X 1 ', commune: ' Gand ', codePostal: ' 9000 ' }), d)
    expect(await stockage.lire(CLE_COORDONNEES)).toEqual({
      telephoneE164: '+32477492422',
      whatsappE164: '+32477492422',
      email: 'contact@betapro.be',
      adresse: 'Rue X 1',
      codePostal: '9000',
      commune: 'Gand',
      horaires: { fr: D.horaires.fr, nl: D.horaires.nl },
      horairesNlAVerifier: false,
      modifieLe: '2026-12-21T10:00:00.000Z',
    })
  })

  it('un français changé sans toucher au néerlandais : le néerlandais est retraduit, à vérifier', async () => {
    const { d, stockage, envoyes } = monde()
    await enregistrerCoordonnees(base({ horairesFr: 'Du lundi au samedi' }), d)
    expect(envoyes).toEqual([['Du lundi au samedi']])
    expect((await lireCoordonnees(stockage))?.horaires).toEqual({ fr: 'Du lundi au samedi', nl: 'NL:Du lundi au samedi' })
  })

  it('un néerlandais corrigé à la main est gardé et n’est plus à vérifier', async () => {
    const { d, stockage, envoyes } = monde()
    await stockage.ecrire(CLE_COORDONNEES, { ...D, horairesNlAVerifier: true, modifieLe: 'avant' })
    await enregistrerCoordonnees(base({ horairesFr: 'Du lundi au samedi', horairesNl: 'Maandag tot zaterdag' }), d)
    expect(envoyes).toEqual([])
    const c = await lireCoordonnees(stockage)
    expect(c?.horaires.nl).toBe('Maandag tot zaterdag')
    expect(c?.horairesNlAVerifier).toBe(false)
  })

  it('français inchangé : le néerlandais reste, et « à vérifier » aussi', async () => {
    const { d, stockage, envoyes } = monde()
    await stockage.ecrire(CLE_COORDONNEES, { ...D, horairesNlAVerifier: true, modifieLe: 'avant' })
    await enregistrerCoordonnees(base({ commune: 'Asse' }), d)
    expect(envoyes).toEqual([])
    expect((await lireCoordonnees(stockage))?.horairesNlAVerifier).toBe(true)
  })

  it('panne de traduction : le français est repris tel quel en néerlandais, à vérifier (comme pour les textes de photo)', async () => {
    const { d, stockage } = monde({ traducteur: { traduire: async () => ({ etat: 'panne' }), usage: async () => null } })
    expect(await enregistrerCoordonnees(base({ horairesFr: 'Du lundi au samedi' }), d)).toEqual({ etat: 'ok' })
    const c = await lireCoordonnees(stockage)
    expect(c?.horaires.nl).toBe('Du lundi au samedi')
    expect(c?.horairesNlAVerifier).toBe(true)
  })

  it('quota épuisé : néerlandais gardé à vérifier ; néerlandais vide refusé sans écriture', async () => {
    const { d, stockage, epuiser } = monde()
    await epuiser()
    expect(await enregistrerCoordonnees(base({ horairesFr: 'Du lundi au samedi' }), d)).toEqual({ etat: 'ok' })
    expect((await lireCoordonnees(stockage))?.horairesNlAVerifier).toBe(true)

    const vide = monde()
    await vide.epuiser()
    expect(await enregistrerCoordonnees(base({ horairesNl: '' }), vide.d)).toEqual({ etat: 'refuse', raison: 'nl_manquant' })
    expect(await vide.stockage.lire(CLE_COORDONNEES)).toBeNull()
  })

  it('un néerlandais vide est traduit quand la traduction marche', async () => {
    const { d, stockage } = monde()
    await enregistrerCoordonnees(base({ horairesNl: '' }), d)
    expect((await lireCoordonnees(stockage))?.horaires.nl).toBe(`NL:${D.horaires.fr}`)
  })
})
