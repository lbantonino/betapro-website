import { afterEach, describe, expect, it, vi } from 'vitest'
import { cloudinary } from '../photos/cloudinary'
import { p } from '../photos/essai'
import type { Photo } from '../photos/types'
import { stockageMemoire } from '../stockage'
import { espaceAdmin } from './espace'
import {
  changerPublication,
  deplacerRealisation,
  ecrivainCloudinary,
  mettreALaCorbeille,
  modifierRealisation,
  nomDepuisPublicId,
  publierRealisations,
  restaurerRealisation,
  type DependancesRealisations,
  type EcrivainRealisations,
  type SaisieRealisation,
} from './realisations'
import type { Traducteur } from './traduction'

const espace = espaceAdmin({})
const dossier = espace.dossierRealisations
const id = (nom: string) => `${dossier}/${nom}`

type Ecriture = { type: 'contexte'; publicId: string; contexte: Record<string, string> } | { type: 'etiquette'; publicId: string; etiquette: string } | { type: 'suppression'; publicId: string }

function monde(photos: Photo[] = [], opts: { traducteur?: Traducteur | null; epuise?: boolean } = {}) {
  const ecritures: Ecriture[] = []
  const ecrivain: EcrivainRealisations = {
    async ecrireContexte(publicId, contexte) {
      ecritures.push({ type: 'contexte', publicId, contexte })
    },
    async etiqueter(publicId, etiquette) {
      ecritures.push({ type: 'etiquette', publicId, etiquette })
    },
    async supprimer(publicId) {
      ecritures.push({ type: 'suppression', publicId })
    },
    async supprimerLot(publicIds) {
      for (const publicId of publicIds) ecritures.push({ type: 'suppression', publicId })
      return publicIds
    },
  }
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
  const stockage = stockageMemoire()
  const d: DependancesRealisations = {
    lister: async () => photos,
    ecrivain,
    espace,
    traduction: { traducteur, stockage, expediteur: { envoyer: async () => {} }, emailDeveloppeur: 'dev@example.com' },
    maintenant: () => new Date('2026-12-18T10:00:00Z'),
  }
  if (opts.epuise) stockage.ecrire('traduction/etat', { epuise: true, alerte90: false })
  return { d, ecritures, envoyes }
}

const contextes = (e: Ecriture[]) => e.filter((x): x is Extract<Ecriture, { type: 'contexte' }> => x.type === 'contexte')
const saisie = (nom: string, plus: Partial<SaisieRealisation> = {}): SaisieRealisation => ({
  publicId: id(nom),
  metier: 'carrelage',
  titreFr: `Titre ${nom}`,
  legendeFr: `Légende ${nom}`,
  surRealisations: true,
  surService: true,
  ...plus,
})
const existantes = () => [1, 2, 3].map((o) => p({ publicId: id(`ex${o}`), ordre: o }))

describe('nomDepuisPublicId', () => {
  it('rend le dernier segment', () => {
    expect(nomDepuisPublicId('betapro/realisations/cuisine')).toBe('cuisine')
    expect(nomDepuisPublicId('cuisine')).toBe('cuisine')
  })
})

describe('publierRealisations : ce qu’il advient du néerlandais', () => {
  it('« traduit » quand DeepL a traduit les champs manquants', async () => {
    const { d } = monde()
    expect(await publierRealisations([saisie('a')], d)).toEqual({ etat: 'ok', nl: 'traduit' })
  })

  it('« a_verifier » sans clé DeepL (le néerlandais reprend le français)', async () => {
    const { d } = monde([], { traducteur: null })
    expect(await publierRealisations([saisie('a')], d)).toEqual({ etat: 'ok', nl: 'a_verifier' })
  })

  it('« a_verifier » après une panne de DeepL', async () => {
    const { d } = monde([], {
      traducteur: { traduire: async () => ({ etat: 'panne' }), usage: async () => null },
    })
    expect(await publierRealisations([saisie('a')], d)).toEqual({ etat: 'ok', nl: 'a_verifier' })
  })

  it('« saisi » quand tout le néerlandais a été écrit à la main', async () => {
    const { d, envoyes } = monde()
    expect(await publierRealisations([saisie('a', { titreNl: 'Titel', legendeNl: 'Bijschrift' })], d)).toEqual({ etat: 'ok', nl: 'saisi' })
    expect(envoyes).toHaveLength(0)
  })
})

describe('publierRealisations', () => {
  it('publie deux saisies en tête, traduites, avec l’étiquette de l’espace', async () => {
    const { d, ecritures, envoyes } = monde(existantes())
    const r = await publierRealisations([saisie('a'), saisie('b')], d)
    expect(r).toEqual({ etat: 'ok', nl: 'traduit' })
    expect(envoyes).toHaveLength(1)
    const c = contextes(ecritures)
    expect(c.map((x) => x.publicId)).toEqual([id('a'), id('b')])
    expect(c[0].contexte).toEqual({
      titre_fr: 'Titre a',
      titre_nl: 'NL:Titre a',
      legende_fr: 'Légende a',
      legende_nl: 'NL:Légende a',
      metier: 'carrelage',
      sur_realisations: '1',
      sur_service: '1',
      publiee: '1',
      ordre: '-1',
      corbeille: '',
      nl_a_verifier: '',
    })
    expect(c[1].contexte.ordre).toBe('0')
    // le contexte d'abord, puis l'étiquette : la photo n'est visible qu'une fois complète
    expect(ecritures.map((x) => `${x.type}:${x.publicId.split('/').pop()}`)).toEqual([
      'contexte:a',
      'etiquette:a',
      'contexte:b',
      'etiquette:b',
    ])
    expect(ecritures.filter((x) => x.type === 'etiquette').every((x) => x.type === 'etiquette' && x.etiquette === 'essai-realisation')).toBe(true)
  })

  it('ignore la corbeille pour calculer l’ordre, et compte 0 quand il n’y a rien', async () => {
    const { d, ecritures } = monde([p({ publicId: id('x'), ordre: -9, corbeilleLe: '2026-12-01T00:00:00Z' }), p({ publicId: id('y'), ordre: 5 })])
    await publierRealisations([saisie('a')], d)
    expect(contextes(ecritures)[0].contexte.ordre).toBe('4')
    const vide = monde([])
    await publierRealisations([saisie('a'), saisie('b')], vide.d)
    expect(contextes(vide.ecritures).map((x) => x.contexte.ordre)).toEqual(['-2', '-1'])
  })

  it('refuse sans rien écrire ni traduire à la première saisie invalide', async () => {
    const { d, ecritures, envoyes } = monde(existantes())
    const r = await publierRealisations([saisie('a'), saisie('b', { titreFr: '   ' })], d)
    expect(r).toEqual({ etat: 'refuse', raison: 'texte_manquant', index: 1 })
    expect(ecritures).toEqual([])
    expect(envoyes).toEqual([])
  })

  it('refuse un titre de 81 caractères, une légende de 301, un NL trop long', async () => {
    const { d, ecritures } = monde()
    expect(await publierRealisations([saisie('a', { titreFr: 'x'.repeat(81) })], d)).toEqual({ etat: 'refuse', raison: 'texte_trop_long', index: 0 })
    expect(await publierRealisations([saisie('a', { legendeFr: 'x'.repeat(301) })], d)).toMatchObject({ raison: 'texte_trop_long' })
    expect(await publierRealisations([saisie('a', { titreNl: 'x'.repeat(81) })], d)).toMatchObject({ raison: 'texte_trop_long' })
    expect(await publierRealisations([saisie('a', { titreFr: 'x'.repeat(80) })], d)).toEqual({ etat: 'ok', nl: 'traduit' })
    expect(contextes(ecritures)).toHaveLength(1)
  })

  it('refuse un publicId hors du dossier de l’espace', async () => {
    const { d, ecritures } = monde()
    for (const publicId of ['betapro/realisations/a', `${dossier}/`, `${dossier}/a/b`, 'a']) {
      expect(await publierRealisations([saisie('a', { publicId })], d)).toEqual({ etat: 'refuse', raison: 'hors_dossier', index: 0 })
    }
    expect(ecritures).toEqual([])
  })

  it('traduit en un seul appel, garde le néerlandais saisi, et laisse vide une légende vide', async () => {
    const { d, ecritures, envoyes } = monde()
    await publierRealisations([saisie('a', { titreNl: 'Mijn titel' }), saisie('b', { legendeFr: '' })], d)
    expect(envoyes).toEqual([['Légende a', 'Titre b']])
    const c = contextes(ecritures)
    expect(c[0].contexte).toMatchObject({ titre_nl: 'Mijn titel', legende_nl: 'NL:Légende a' })
    expect(c[1].contexte).toMatchObject({ titre_nl: 'NL:Titre b', legende_nl: '' })
  })

  it('quota épuisé : refuse un titre NL absent, sans rien écrire', async () => {
    const { d, ecritures } = monde([], { epuise: true })
    expect(await publierRealisations([saisie('a'), saisie('b', { titreNl: 'Titel' })], d)).toEqual({ etat: 'refuse', raison: 'nl_manquant', index: 0 })
    expect(ecritures).toEqual([])
  })

  it('quota épuisé : exige la légende NL seulement si la légende française existe', async () => {
    const m = monde([], { epuise: true })
    expect(await publierRealisations([saisie('a', { titreNl: 'Titel' })], m.d)).toMatchObject({ raison: 'nl_manquant', index: 0 })
    expect(await publierRealisations([saisie('a', { titreNl: 'Titel', legendeFr: '' })], m.d)).toEqual({ etat: 'ok', nl: 'saisi' })
    expect(await publierRealisations([saisie('b', { titreNl: 'Titel', legendeNl: 'Bijschrift' })], m.d)).toEqual({ etat: 'ok', nl: 'saisi' })
  })

  it('titres NL fournis : publie sans appeler DeepL', async () => {
    const { d, ecritures, envoyes } = monde()
    const r = await publierRealisations([saisie('a', { titreNl: 'Titel', legendeNl: 'Bijschrift' })], d)
    expect(r).toEqual({ etat: 'ok', nl: 'saisi' })
    expect(envoyes).toEqual([])
    expect(contextes(ecritures)[0].contexte).toMatchObject({ titre_nl: 'Titel', legende_nl: 'Bijschrift', nl_a_verifier: '' })
  })

  it('panne DeepL : publie avec le français en néerlandais et « à vérifier »', async () => {
    const panne: Traducteur = { traduire: async () => ({ etat: 'panne' }), usage: async () => null }
    const { d, ecritures } = monde([], { traducteur: panne })
    const r = await publierRealisations([saisie('a', { titreNl: 'Titel' }), saisie('b')], d)
    expect(r).toEqual({ etat: 'ok', nl: 'a_verifier' })
    const c = contextes(ecritures)
    expect(c[0].contexte).toMatchObject({ titre_nl: 'Titel', legende_nl: 'Légende a', nl_a_verifier: '1' })
    expect(c[1].contexte).toMatchObject({ titre_nl: 'Titre b', nl_a_verifier: '1' })
  })

  it('une saisie sans besoin de traduction n’est pas marquée « à vérifier » par la panne des autres', async () => {
    const panne: Traducteur = { traduire: async () => ({ etat: 'panne' }), usage: async () => null }
    const { d, ecritures } = monde([], { traducteur: panne })
    await publierRealisations([saisie('a', { titreNl: 'Titel', legendeNl: 'Bijschrift' }), saisie('b')], d)
    const c = contextes(ecritures)
    expect(c[0].contexte.nl_a_verifier).toBe('')
    expect(c[1].contexte.nl_a_verifier).toBe('1')
  })
})

describe('modifierRealisation', () => {
  const photo = () =>
    p({ publicId: id('cuisine'), titre: { fr: 'Cuisine', nl: 'Keuken' }, legende: { fr: 'Belle', nl: 'Mooi' }, ordre: 2 })
  const modif = { metier: 'carrelage' as const, titreFr: 'Cuisine', legendeFr: 'Belle', titreNl: 'Keuken', legendeNl: 'Mooi', surRealisations: true, surService: true }

  it('retraduit le néerlandais quand seul le français change', async () => {
    const { d, ecritures, envoyes } = monde([photo()])
    const r = await modifierRealisation('cuisine', { ...modif, titreFr: 'Cuisine ouverte' }, d)
    expect(r).toEqual({ etat: 'ok' })
    expect(envoyes).toEqual([['Cuisine ouverte']])
    expect(contextes(ecritures)[0].contexte).toMatchObject({ titre_fr: 'Cuisine ouverte', titre_nl: 'NL:Cuisine ouverte', legende_nl: 'Mooi', nl_a_verifier: '' })
  })

  it('garde le néerlandais corrigé à la main et lève « à vérifier »', async () => {
    const a = { ...photo(), nlAVerifier: true }
    const { d, ecritures, envoyes } = monde([a])
    await modifierRealisation('cuisine', { ...modif, titreFr: 'Cuisine ouverte', titreNl: 'Open keuken' }, d)
    expect(envoyes).toEqual([])
    expect(contextes(ecritures)[0].contexte).toMatchObject({ titre_nl: 'Open keuken', nl_a_verifier: '' })
  })

  it('ne touche pas au drapeau quand ni le français ni le néerlandais ne changent', async () => {
    const { d, ecritures, envoyes } = monde([{ ...photo(), nlAVerifier: true }])
    await modifierRealisation('cuisine', { ...modif, metier: 'toiture' }, d)
    expect(envoyes).toEqual([])
    expect(contextes(ecritures)[0].contexte).toMatchObject({ metier: 'toiture', nl_a_verifier: '1' })
  })

  it('quota épuisé : garde le néerlandais saisi et marque « à vérifier », sans refuser', async () => {
    const { d, ecritures } = monde([photo()], { epuise: true })
    const r = await modifierRealisation('cuisine', { ...modif, titreFr: 'Cuisine ouverte' }, d)
    expect(r).toEqual({ etat: 'ok' })
    expect(contextes(ecritures)[0].contexte).toMatchObject({ titre_nl: 'Keuken', nl_a_verifier: '1' })
  })

  it('panne DeepL : le français sert de néerlandais, « à vérifier »', async () => {
    const panne: Traducteur = { traduire: async () => ({ etat: 'panne' }), usage: async () => null }
    const { d, ecritures } = monde([photo()], { traducteur: panne })
    await modifierRealisation('cuisine', { ...modif, legendeFr: 'Très belle' }, d)
    expect(contextes(ecritures)[0].contexte).toMatchObject({ legende_nl: 'Très belle', nl_a_verifier: '1' })
  })

  it('titre NL vidé : retraduit, jamais écrit vide', async () => {
    const { d, ecritures, envoyes } = monde([photo()])
    expect(await modifierRealisation('cuisine', { ...modif, titreNl: '  ' }, d)).toEqual({ etat: 'ok' })
    expect(envoyes).toEqual([['Cuisine']])
    expect(contextes(ecritures)[0].contexte).toMatchObject({ titre_nl: 'NL:Cuisine', legende_nl: 'Mooi' })
  })

  it('titre NL vidé et quota épuisé : nl_manquant, rien d’écrit', async () => {
    const { d, ecritures } = monde([photo()], { epuise: true })
    expect(await modifierRealisation('cuisine', { ...modif, titreNl: '' }, d)).toEqual({ etat: 'refuse', raison: 'nl_manquant' })
    expect(ecritures).toEqual([])
  })

  it('légende NL vidée alors que la légende FR existe : retraduite', async () => {
    const { d, ecritures, envoyes } = monde([photo()])
    await modifierRealisation('cuisine', { ...modif, legendeNl: '' }, d)
    expect(envoyes).toEqual([['Belle']])
    expect(contextes(ecritures)[0].contexte).toMatchObject({ titre_nl: 'Keuken', legende_nl: 'NL:Belle' })
  })

  it('légende FR et NL vidées : écrites vides, sans traduction', async () => {
    const { d, ecritures, envoyes } = monde([photo()])
    await modifierRealisation('cuisine', { ...modif, legendeFr: '', legendeNl: '' }, d)
    expect(envoyes).toEqual([])
    expect(contextes(ecritures)[0].contexte).toMatchObject({ legende_fr: '', legende_nl: '' })
  })

  it('valide les textes et retrouve la photo', async () => {
    const { d, ecritures } = monde([photo(), p({ publicId: id('vieille'), corbeilleLe: '2026-12-01T00:00:00Z' })])
    expect(await modifierRealisation('cuisine', { ...modif, titreFr: '' }, d)).toEqual({ etat: 'refuse', raison: 'texte_manquant' })
    expect(await modifierRealisation('cuisine', { ...modif, legendeFr: 'x'.repeat(301) }, d)).toMatchObject({ raison: 'texte_trop_long' })
    expect(await modifierRealisation('inconnue', modif, d)).toEqual({ etat: 'refuse', raison: 'introuvable' })
    expect(await modifierRealisation('vieille', modif, d)).toEqual({ etat: 'refuse', raison: 'introuvable' })
    expect(ecritures).toEqual([])
  })
})

describe('destination des réalisations', () => {
  it('publierRealisations écrit les deux clés de destination', async () => {
    const { d, ecritures } = monde(existantes())
    await publierRealisations([saisie('a', { surRealisations: true, surService: false }), saisie('b', { surRealisations: false, surService: true })], d)
    const c = contextes(ecritures)
    expect(c[0].contexte).toMatchObject({ sur_realisations: '1', sur_service: '0' })
    expect(c[1].contexte).toMatchObject({ sur_realisations: '0', sur_service: '1' })
  })

  it('publierRealisations refuse deux destinations décochées, sans traduction ni écriture', async () => {
    const { d, ecritures, envoyes } = monde(existantes())
    const r = await publierRealisations([saisie('a'), saisie('b', { surRealisations: false, surService: false })], d)
    expect(r).toEqual({ etat: 'refuse', raison: 'destination_manquante', index: 1 })
    expect(ecritures).toHaveLength(0)
    expect(envoyes).toHaveLength(0)
  })

  it('modifierRealisation écrit les deux clés', async () => {
    const { d, ecritures } = monde([p({ publicId: id('cuisine'), titre: { fr: 'Cuisine', nl: 'Keuken' }, legende: { fr: 'Belle', nl: 'Mooi' } })])
    const r = await modifierRealisation('cuisine', { metier: 'carrelage', titreFr: 'Cuisine', legendeFr: 'Belle', titreNl: 'Keuken', legendeNl: 'Mooi', surRealisations: false, surService: true }, d)
    expect(r).toEqual({ etat: 'ok' })
    expect(contextes(ecritures)[0].contexte).toMatchObject({ sur_realisations: '0', sur_service: '1' })
  })

  it('modifierRealisation refuse deux destinations décochées, sans écriture', async () => {
    const { d, ecritures } = monde([p({ publicId: id('cuisine') })])
    const r = await modifierRealisation('cuisine', { metier: 'carrelage', titreFr: 'Cuisine', legendeFr: 'Belle', titreNl: 'Keuken', legendeNl: 'Mooi', surRealisations: false, surService: false }, d)
    expect(r).toEqual({ etat: 'refuse', raison: 'destination_manquante' })
    expect(ecritures).toHaveLength(0)
  })
})

describe('changerPublication', () => {
  it('écrit publiee, et refuse une photo absente ou à la corbeille', async () => {
    const { d, ecritures } = monde([p({ publicId: id('a') }), p({ publicId: id('c'), corbeilleLe: '2026-12-01T00:00:00Z' })])
    expect(await changerPublication('a', false, d)).toEqual({ etat: 'ok' })
    expect(contextes(ecritures)).toEqual([{ type: 'contexte', publicId: id('a'), contexte: { publiee: '0' } }])
    expect(await changerPublication('a', true, d)).toEqual({ etat: 'ok' })
    expect(contextes(ecritures)[1].contexte).toEqual({ publiee: '1' })
    expect(await changerPublication('c', true, d)).toEqual({ etat: 'refuse', raison: 'introuvable' })
    expect(await changerPublication('zzz', true, d)).toEqual({ etat: 'refuse', raison: 'introuvable' })
  })
})

describe('deplacerRealisation', () => {
  const GALERIE = { liste: 'galerie', metier: null } as const
  const abc = () => [
    p({ publicId: id('a'), ordre: 1, metier: 'toiture' }),
    p({ publicId: id('b'), ordre: 2, metier: 'carrelage' }),
    p({ publicId: id('c'), ordre: 3, metier: 'toiture' }),
  ]
  const ordres = (e: Ecriture[]) => contextes(e).map((x) => [nomDepuisPublicId(x.publicId), x.contexte.ordre])

  it('descend A : B=1, A=2, C=3, et n’écrit que ce qui change', async () => {
    const { d, ecritures } = monde(abc())
    expect(await deplacerRealisation('a', 1, GALERIE, d)).toEqual({ etat: 'ok' })
    expect(ordres(ecritures)).toEqual([['b', '1'], ['a', '2']])
  })

  it('galerie filtrée : le voisin est celui du même métier dans la galerie', async () => {
    const { d, ecritures } = monde(abc())
    expect(await deplacerRealisation('a', 1, { liste: 'galerie', metier: 'toiture' }, d)).toEqual({ etat: 'ok' })
    // A et C échangent leurs places dans la liste complète : C, B, A
    expect(ordres(ecritures)).toEqual([['c', '1'], ['a', '3']])
  })

  it('galerie : une photo du service seul n’est pas une voisine', async () => {
    const { d, ecritures } = monde([
      p({ publicId: id('a'), ordre: 1 }),
      p({ publicId: id('b'), ordre: 2, surRealisations: false }),
      p({ publicId: id('c'), ordre: 3 }),
    ])
    expect(await deplacerRealisation('c', -1, GALERIE, d)).toEqual({ etat: 'ok' })
    // C, B, A : B garde sa place
    expect(ordres(ecritures)).toEqual([['c', '1'], ['a', '3']])
  })

  it('page d’un service : le voisin est du même métier et coché pour le service', async () => {
    const { d, ecritures } = monde([
      p({ publicId: id('a'), ordre: 1, metier: 'toiture', surRealisations: false }),
      p({ publicId: id('b'), ordre: 2, metier: 'carrelage', surRealisations: false }),
      p({ publicId: id('c'), ordre: 3, metier: 'toiture' }),
    ])
    expect(await deplacerRealisation('c', -1, { liste: 'service', metier: 'toiture' }, d)).toEqual({ etat: 'ok' })
    expect(ordres(ecritures)).toEqual([['c', '1'], ['a', '3']])
  })

  it('monter la première ou descendre la dernière : ok, rien d’écrit', async () => {
    const { d, ecritures } = monde(abc())
    expect(await deplacerRealisation('a', -1, GALERIE, d)).toEqual({ etat: 'ok' })
    expect(await deplacerRealisation('c', 1, GALERIE, d)).toEqual({ etat: 'ok' })
    expect(await deplacerRealisation('b', 1, { liste: 'galerie', metier: 'carrelage' }, d)).toEqual({ etat: 'ok' })
    expect(ecritures).toEqual([])
  })

  it('renumérote de 1 à n quand les ordres sont négatifs ou en double, et ignore la corbeille', async () => {
    const { d, ecritures } = monde([
      p({ publicId: id('a'), ordre: -1 }),
      p({ publicId: id('b'), ordre: 0 }),
      p({ publicId: id('x'), ordre: 1, corbeilleLe: '2026-12-01T00:00:00Z' }),
      p({ publicId: id('c'), ordre: 0, creeeLe: '2025-01-01T00:00:00Z' }),
    ])
    await deplacerRealisation('a', 1, GALERIE, d)
    // tri : a(-1), b(0, plus récente), c(0) ; après échange : b, a, c
    expect(ordres(ecritures)).toEqual([['b', '1'], ['a', '2'], ['c', '3']])
  })

  it('refuse une photo inconnue, à la corbeille, ou hors de la liste demandée', async () => {
    const { d, ecritures } = monde([
      ...abc(),
      p({ publicId: id('x'), ordre: 4, corbeilleLe: '2026-12-01T00:00:00Z' }),
      p({ publicId: id('s'), ordre: 5, surRealisations: false }),
    ])
    expect(await deplacerRealisation('zzz', 1, GALERIE, d)).toEqual({ etat: 'refuse', raison: 'introuvable' })
    expect(await deplacerRealisation('x', -1, GALERIE, d)).toEqual({ etat: 'refuse', raison: 'introuvable' })
    expect(await deplacerRealisation('b', 1, { liste: 'galerie', metier: 'toiture' }, d)).toEqual({ etat: 'refuse', raison: 'introuvable' })
    expect(await deplacerRealisation('s', -1, GALERIE, d)).toEqual({ etat: 'refuse', raison: 'introuvable' })
    expect(await deplacerRealisation('b', 1, { liste: 'service', metier: 'toiture' }, d)).toEqual({ etat: 'refuse', raison: 'introuvable' })
    expect(ecritures).toEqual([])
  })
})

describe('corbeille', () => {
  it('met à la corbeille avec la date, puis restaure', async () => {
    const m = monde([p({ publicId: id('a') }), p({ publicId: id('b'), corbeilleLe: '2026-12-01T00:00:00Z' })])
    expect(await mettreALaCorbeille('a', m.d)).toEqual({ etat: 'ok' })
    expect(contextes(m.ecritures)[0]).toEqual({ type: 'contexte', publicId: id('a'), contexte: { corbeille: '2026-12-18T10:00:00.000Z' } })
    expect(await restaurerRealisation('b', m.d)).toEqual({ etat: 'ok' })
    expect(contextes(m.ecritures)[1]).toEqual({ type: 'contexte', publicId: id('b'), contexte: { corbeille: '' } })
  })

  it('refuse de restaurer une photo à la corbeille depuis 31 jours, l’accepte à 29', async () => {
    // « Maintenant » vaut le 18/12/2026 à 10 h.
    const m = monde([
      p({ publicId: id('vieille'), corbeilleLe: '2026-11-17T10:00:00Z' }),
      p({ publicId: id('recente'), corbeilleLe: '2026-11-19T10:00:00Z' }),
    ])
    expect(await restaurerRealisation('vieille', m.d)).toEqual({ etat: 'refuse', raison: 'introuvable' })
    expect(m.ecritures).toEqual([])
    expect(await restaurerRealisation('recente', m.d)).toEqual({ etat: 'ok' })
  })

  it('refuse les cas impossibles', async () => {
    const { d, ecritures } = monde([p({ publicId: id('a') }), p({ publicId: id('b'), corbeilleLe: '2026-12-01T00:00:00Z' })])
    expect(await mettreALaCorbeille('b', d)).toEqual({ etat: 'refuse', raison: 'introuvable' })
    expect(await restaurerRealisation('a', d)).toEqual({ etat: 'refuse', raison: 'introuvable' })
    expect(await restaurerRealisation('zzz', d)).toEqual({ etat: 'refuse', raison: 'introuvable' })
    expect(ecritures).toEqual([])
  })
})

describe('ecrivainCloudinary', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('refuse clairement quand Cloudinary n’est pas configuré', () => {
    vi.stubEnv('CLOUDINARY_CLOUD_NAME', '')
    expect(() => ecrivainCloudinary()).toThrow(/Cloudinary/)
  })

  it('passe le contexte en objet, pose l’étiquette et supprime avec invalidation', async () => {
    vi.stubEnv('CLOUDINARY_CLOUD_NAME', 'demo')
    vi.stubEnv('CLOUDINARY_API_KEY', 'cle')
    vi.stubEnv('CLOUDINARY_API_SECRET', 'secret')
    const ctx = vi.spyOn(cloudinary.uploader, 'add_context').mockResolvedValue({})
    const tag = vi.spyOn(cloudinary.uploader, 'add_tag').mockResolvedValue({})
    const del = vi.spyOn(cloudinary.uploader, 'destroy').mockResolvedValue({})
    const e = ecrivainCloudinary()
    await e.ecrireContexte('a/b', { titre_fr: 'x | y' })
    await e.etiqueter('a/b', 'realisation')
    await e.supprimer('a/b')
    expect(ctx).toHaveBeenCalledWith({ titre_fr: 'x | y' }, ['a/b'])
    expect(tag).toHaveBeenCalledWith('realisation', ['a/b'])
    expect(del).toHaveBeenCalledWith('a/b', { invalidate: true })
  })
})
