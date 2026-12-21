import { describe, expect, it } from 'vitest'
import { IMAGES, type CleImage } from '@/content/images'
import { METIERS } from '@/content/metiers'
import { espaceAdmin } from '../admin/espace'
import type { Traducteur } from '../admin/traduction'
import { stockageMemoire } from '../stockage'
import {
  EMPLACEMENTS,
  GROUPES,
  SEUILS,
  estCleImage,
  fusionnerImages,
  lireChoix,
  modifierTexteAlt,
  remplacerPhoto,
  revenirPhotoAvant,
  type ChoixPhoto,
  type DependancesPhotosSite,
  type NouvellePhoto,
} from './choix'
import { emplacementsDe, publicIdsUtilises } from './emplacements'

const espace = espaceAdmin({})
const id = (nom: string) => `${espace.dossierSite}/${nom}`
const idR = (nom: string) => `${espace.dossierRealisations}/${nom}`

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
  let jour = 18
  const d: DependancesPhotosSite = {
    stockage,
    espace,
    traduction: { traducteur, stockage, expediteur: { envoyer: async () => {} }, emailDeveloppeur: 'dev@example.com' },
    maintenant: () => new Date(`2026-12-${jour}T10:00:00Z`),
  }
  const epuiser = () => stockage.ecrire('traduction/etat', { epuise: true, alerte90: false })
  if (opts.epuise) void epuiser()
  return { d, stockage, envoyes, epuiser, jourSuivant: () => void jour++ }
}

const photo = (nom: string, extra: Partial<NouvellePhoto> = {}): NouvellePhoto => ({
  publicId: id(nom),
  largeur: 3000,
  position: '50% 40%',
  altFr: `Photo ${nom}`,
  ...extra,
})

const choixDe = (s: ReturnType<typeof stockageMemoire>, cle: CleImage) => s.lire<ChoixPhoto>(`photos-site/${cle}`)

describe('catalogue', () => {
  it('seuils : 1600 pour les grandes photos, 800 pour les autres', () => {
    expect(SEUILS.heros).toBe(1600)
    expect(SEUILS.contact).toBe(1600)
    expect(SEUILS.toiture).toBe(800)
    expect(SEUILS.rappel).toBe(800)
    expect(SEUILS.realisations).toBe(1600)
  })

  it('le groupe « Pages » et l’emplacement du haut de la page Réalisations', () => {
    expect(GROUPES.find((g) => g.nom === 'Pages')?.cles).toEqual(['services', 'realisations', 'contact'])
    expect(EMPLACEMENTS.realisations).toEqual({ nom: 'Réalisations', ou: 'Haut de la page Réalisations' })
  })

  it('les groupes couvrent les 15 clés, une fois chacune, métiers dans l’ordre de METIERS', () => {
    const toutes = GROUPES.flatMap((g) => g.cles)
    expect([...toutes].sort()).toEqual(Object.keys(IMAGES).sort())
    expect(new Set(toutes).size).toBe(15)
    expect(GROUPES.find((g) => g.nom === 'Métiers')?.cles).toEqual(METIERS.map((m) => m.image))
    for (const cle of toutes) expect(EMPLACEMENTS[cle].nom).not.toBe('')
  })

  it('estCleImage ne reconnaît que les clés d’IMAGES', () => {
    expect(estCleImage('toiture')).toBe(true)
    expect(estCleImage('toString')).toBe(false)
    expect(estCleImage('nimporte')).toBe(false)
  })
})

describe('fusionnerImages', () => {
  it('sans choix, vaut IMAGES', () => {
    expect(fusionnerImages({})).toEqual(IMAGES)
  })

  it('un choix pour toiture ne change que toiture', () => {
    const choix: ChoixPhoto = {
      publicId: id('nouvelle'),
      position: '10% 90%',
      alt: { fr: 'Toit', nl: 'Dak' },
      altNlAVerifier: false,
      remplaceeLe: '2026-12-18T10:00:00.000Z',
      avant: null,
      aEffacer: [],
    }
    const images = fusionnerImages({ toiture: choix })
    expect(images.toiture).toEqual({ publicId: id('nouvelle'), position: '10% 90%', alt: { fr: 'Toit', nl: 'Dak' } })
    expect({ ...images, toiture: IMAGES.toiture }).toEqual(IMAGES)
  })
})

describe('lireChoix', () => {
  it('ignore les clés qui ne sont pas une clé d’image', async () => {
    const { d, stockage } = monde()
    await remplacerPhoto('toiture', photo('a'), d)
    await stockage.ecrire('photos-site/inconnue', { publicId: 'x' })
    const choix = await lireChoix(stockage)
    expect(Object.keys(choix)).toEqual(['toiture'])
  })
})

describe('remplacerPhoto', () => {
  it('premier remplacement : « avant » est la photo par défaut, le néerlandais est traduit', async () => {
    const { d, stockage, envoyes } = monde()
    expect(await remplacerPhoto('heros', photo('a'), d)).toEqual({ etat: 'ok' })
    const c = await choixDe(stockage, 'heros')
    expect(c?.publicId).toBe(id('a'))
    expect(c?.alt).toEqual({ fr: 'Photo a', nl: 'NL:Photo a' })
    expect(c?.altNlAVerifier).toBe(false)
    expect(c?.avant?.publicId).toBe(IMAGES.heros.publicId)
    expect(c?.avant?.alt).toEqual(IMAGES.heros.alt)
    expect(c?.remplaceeLe).toBe('2026-12-18T10:00:00.000Z')
    expect(c?.aEffacer).toEqual([])
    expect(envoyes).toEqual([['Photo a']])
  })

  it('réenregistrer la même photo ne change que le point et le texte : « avant » et « à effacer » restent', async () => {
    const { d, stockage, jourSuivant } = monde()
    await remplacerPhoto('heros', photo('a'), d)
    jourSuivant()
    await remplacerPhoto('heros', photo('b'), d)
    const apres = await choixDe(stockage, 'heros')
    jourSuivant()
    expect(await remplacerPhoto('heros', photo('b', { position: '10% 90%', altFr: 'Autre phrase' }), d)).toEqual({ etat: 'ok' })
    const c = await choixDe(stockage, 'heros')
    expect(c?.position).toBe('10% 90%')
    expect(c?.alt).toEqual({ fr: 'Autre phrase', nl: 'NL:Autre phrase' })
    expect(c?.avant).toEqual(apres?.avant)
    expect(c?.avant?.publicId).toBe(id('a'))
    expect(c?.aEffacer).toEqual(apres?.aEffacer)
    expect(c?.remplaceeLe).toBe(apres?.remplaceeLe)
  })

  it('refuse une photo trop petite, accepte le seuil exact', async () => {
    const { d } = monde()
    expect(await remplacerPhoto('heros', photo('a', { largeur: 1599 }), d)).toEqual({ etat: 'refuse', raison: 'trop_petite' })
    expect(await remplacerPhoto('toiture', photo('b', { largeur: 800 }), d)).toEqual({ etat: 'ok' })
  })

  it('valide dossier, position et textes avant de traduire ou d’écrire', async () => {
    const { d, stockage, envoyes } = monde()
    const raison = async (n: NouvellePhoto) => ((await remplacerPhoto('toiture', n, d)) as { raison: string }).raison
    expect(await raison({ ...photo('a'), publicId: 'betapro/realisations/a' })).toBe('hors_dossier')
    expect(await raison({ ...photo('a'), publicId: `${espace.dossierSite}/` })).toBe('hors_dossier')
    expect(await raison({ ...photo('a'), publicId: `${espace.dossierSite}/x/y` })).toBe('hors_dossier')
    expect(await raison(photo('a', { position: '120% 5%' }))).toBe('position_invalide')
    expect(await raison(photo('a', { position: '50 50' }))).toBe('position_invalide')
    expect(await raison(photo('a', { altFr: '   ' }))).toBe('texte_manquant')
    expect(await raison(photo('a', { altFr: 'x'.repeat(161) }))).toBe('texte_trop_long')
    expect(await raison(photo('a', { altNl: 'x'.repeat(161) }))).toBe('texte_trop_long')
    expect(envoyes).toEqual([])
    expect(await choixDe(stockage, 'toiture')).toBeNull()
  })

  it('un néerlandais saisi est gardé sans traduction', async () => {
    const { d, stockage, envoyes } = monde()
    await remplacerPhoto('toiture', photo('a', { altNl: '  Dak  ' }), d)
    expect((await choixDe(stockage, 'toiture'))?.alt.nl).toBe('Dak')
    expect(envoyes).toEqual([])
  })

  it('quota épuisé sans altNl : nl_manquant, rien d’écrit', async () => {
    const { d, stockage, epuiser } = monde()
    await epuiser()
    expect(await remplacerPhoto('toiture', photo('a'), d)).toEqual({ etat: 'refuse', raison: 'nl_manquant' })
    expect(await choixDe(stockage, 'toiture')).toBeNull()
    // Avec un néerlandais saisi, ça passe.
    expect(await remplacerPhoto('toiture', photo('a', { altNl: 'Dak' }), d)).toEqual({ etat: 'ok' })
  })

  it('traduction de secours : altNlAVerifier', async () => {
    const { d, stockage } = monde({ traducteur: null })
    await remplacerPhoto('toiture', photo('a'), d)
    const c = await choixDe(stockage, 'toiture')
    expect(c?.alt.nl).toBe('Photo a')
    expect(c?.altNlAVerifier).toBe(true)
  })

  it('deuxième remplacement : « avant » = le premier, rien à effacer ; troisième : le premier part à effacer', async () => {
    const { d, stockage, jourSuivant } = monde()
    await remplacerPhoto('toiture', photo('a'), d)
    jourSuivant()
    await remplacerPhoto('toiture', photo('b'), d)
    let c = await choixDe(stockage, 'toiture')
    expect(c?.avant?.publicId).toBe(id('a'))
    expect(c?.aEffacer).toEqual([])
    jourSuivant()
    await remplacerPhoto('toiture', photo('c'), d)
    c = await choixDe(stockage, 'toiture')
    expect(c?.publicId).toBe(id('c'))
    expect(c?.avant?.publicId).toBe(id('b'))
    expect(c?.aEffacer).toEqual([{ publicId: id('a'), depuis: '2026-12-20T10:00:00.000Z' }])
  })

  it('n’envoie jamais à effacer une photo citée dans IMAGES, même partagée (heros et constructionNeuve)', async () => {
    expect(IMAGES.heros.publicId).toBe(IMAGES.constructionNeuve.publicId)
    const { d, stockage } = monde()
    await remplacerPhoto('heros', photo('a'), d)
    await remplacerPhoto('heros', photo('b'), d)
    await remplacerPhoto('heros', photo('c'), d)
    const c = await choixDe(stockage, 'heros')
    expect(c?.aEffacer.map((x) => x.publicId)).toEqual([id('a')])
    expect(c?.aEffacer.map((x) => x.publicId)).not.toContain(IMAGES.heros.publicId)
  })
})

describe('revenirPhotoAvant', () => {
  it('la photo d’avant redevient affichée, la quittée part à effacer, « avant » vaut null', async () => {
    const { d, stockage } = monde()
    await remplacerPhoto('toiture', photo('a'), d)
    await remplacerPhoto('toiture', photo('b'), d)
    expect(await revenirPhotoAvant('toiture', d)).toEqual({ etat: 'ok' })
    const c = await choixDe(stockage, 'toiture')
    expect(c?.publicId).toBe(id('a'))
    expect(c?.alt.fr).toBe('Photo a')
    expect(c?.avant).toBeNull()
    expect(c?.aEffacer.map((x) => x.publicId)).toEqual([id('b')])
    expect(fusionnerImages({ toiture: c! }).toiture.publicId).toBe(id('a'))
  })

  it('refuse le retour quand la photo d’avant est remplacée depuis 31 jours, l’accepte à 29', async () => {
    const { d, stockage } = monde()
    await remplacerPhoto('toiture', photo('a'), d)
    await remplacerPhoto('toiture', photo('b'), d)
    const vingtNeuf = { ...d, maintenant: () => new Date('2027-01-16T10:00:00Z') } // 29 jours après le 18/12
    const trenteEtUn = { ...d, maintenant: () => new Date('2027-01-18T10:00:00Z') }
    expect(await revenirPhotoAvant('toiture', trenteEtUn)).toEqual({ etat: 'refuse', raison: 'introuvable' })
    expect((await choixDe(stockage, 'toiture'))?.publicId).toBe(id('b'))
    expect(await revenirPhotoAvant('toiture', vingtNeuf)).toEqual({ etat: 'ok' })
    expect((await choixDe(stockage, 'toiture'))?.publicId).toBe(id('a'))
  })

  it('un deuxième retour donne introuvable ; sans choix aussi', async () => {
    const { d } = monde()
    expect(await revenirPhotoAvant('toiture', d)).toEqual({ etat: 'refuse', raison: 'introuvable' })
    await remplacerPhoto('toiture', photo('a'), d)
    await revenirPhotoAvant('toiture', d)
    expect(await revenirPhotoAvant('toiture', d)).toEqual({ etat: 'refuse', raison: 'introuvable' })
  })

  it('revenir à la photo par défaut garde le choix, sans jamais l’envoyer à effacer', async () => {
    const { d, stockage } = monde()
    await remplacerPhoto('heros', photo('a'), d)
    await revenirPhotoAvant('heros', d)
    const c = await choixDe(stockage, 'heros')
    expect(c?.publicId).toBe(IMAGES.heros.publicId)
    expect(c?.aEffacer.map((x) => x.publicId)).toEqual([id('a')])
    // Le revenir ne doit pas non plus pousser la photo par défaut quand c'est elle qu'on quitte.
    await remplacerPhoto('heros', photo('b'), d)
    await remplacerPhoto('heros', photo('c'), d)
    expect((await choixDe(stockage, 'heros'))?.aEffacer.map((x) => x.publicId)).not.toContain(IMAGES.heros.publicId)
  })
})

describe('modifierTexteAlt', () => {
  it('sans choix : crée un choix sur la photo par défaut', async () => {
    const { d, stockage } = monde()
    expect(await modifierTexteAlt('toiture', { altFr: 'Nouveau toit', altNl: '' }, d)).toEqual({ etat: 'ok' })
    const c = await choixDe(stockage, 'toiture')
    expect(c?.publicId).toBe(IMAGES.toiture.publicId)
    expect(c?.alt).toEqual({ fr: 'Nouveau toit', nl: 'NL:Nouveau toit' })
    expect(c?.avant).toBeNull()
    expect(c?.aEffacer).toEqual([])
    expect(c?.altNlAVerifier).toBe(false)
  })

  it('français changé, néerlandais intact : retraduit', async () => {
    const { d, stockage } = monde()
    await modifierTexteAlt('toiture', { altFr: 'Toit A', altNl: '' }, d)
    await modifierTexteAlt('toiture', { altFr: 'Toit B', altNl: 'NL:Toit A' }, d)
    expect((await choixDe(stockage, 'toiture'))?.alt).toEqual({ fr: 'Toit B', nl: 'NL:Toit B' })
  })

  it('français et néerlandais changés ensemble : le néerlandais saisi est gardé, à vérifier levé', async () => {
    const { d, stockage, epuiser } = monde({ traducteur: null })
    await modifierTexteAlt('toiture', { altFr: 'Toit A', altNl: '' }, d)
    expect((await choixDe(stockage, 'toiture'))?.altNlAVerifier).toBe(true)
    await epuiser()
    await modifierTexteAlt('toiture', { altFr: 'Toit B', altNl: 'Dak B' }, d)
    const c = await choixDe(stockage, 'toiture')
    expect(c?.alt).toEqual({ fr: 'Toit B', nl: 'Dak B' })
    expect(c?.altNlAVerifier).toBe(false)
  })

  it('néerlandais corrigé à la main (français inchangé) : altNlAVerifier passe à false', async () => {
    const { d, stockage } = monde({ traducteur: null })
    await modifierTexteAlt('toiture', { altFr: 'Toit A', altNl: '' }, d)
    await modifierTexteAlt('toiture', { altFr: 'Toit A', altNl: 'Dak A' }, d)
    const c = await choixDe(stockage, 'toiture')
    expect(c?.alt.nl).toBe('Dak A')
    expect(c?.altNlAVerifier).toBe(false)
  })

  it('quota épuisé : néerlandais vide → nl_manquant sans écriture ; périmé non vide → gardé, à vérifier', async () => {
    const { d, stockage, epuiser } = monde()
    await epuiser()
    expect(await modifierTexteAlt('toiture', { altFr: 'Toit', altNl: '' }, d)).toEqual({ etat: 'refuse', raison: 'nl_manquant' })
    expect(await choixDe(stockage, 'toiture')).toBeNull()
    // Néerlandais par défaut de IMAGES, périmé, gardé.
    expect(await modifierTexteAlt('toiture', { altFr: 'Autre toit', altNl: IMAGES.toiture.alt.nl }, d)).toEqual({ etat: 'ok' })
    const c = await choixDe(stockage, 'toiture')
    expect(c?.alt).toEqual({ fr: 'Autre toit', nl: IMAGES.toiture.alt.nl })
    expect(c?.altNlAVerifier).toBe(true)
  })

  it('conserve la photo, « avant » et « aEffacer » d’un choix existant', async () => {
    const { d, stockage } = monde()
    await remplacerPhoto('toiture', photo('a'), d)
    await remplacerPhoto('toiture', photo('b'), d)
    const avant = await choixDe(stockage, 'toiture')
    await modifierTexteAlt('toiture', { altFr: 'Nouveau', altNl: '' }, d)
    const apres = await choixDe(stockage, 'toiture')
    expect(apres).toMatchObject({ publicId: avant?.publicId, position: avant?.position, avant: avant?.avant, aEffacer: avant?.aEffacer, remplaceeLe: avant?.remplaceeLe })
  })

  it('valide le texte : vide, trop long', async () => {
    const { d } = monde()
    expect(await modifierTexteAlt('toiture', { altFr: ' ', altNl: '' }, d)).toEqual({ etat: 'refuse', raison: 'texte_manquant' })
    expect(await modifierTexteAlt('toiture', { altFr: 'x'.repeat(161), altNl: '' }, d)).toEqual({ etat: 'refuse', raison: 'texte_trop_long' })
  })
})

describe('une réalisation comme photo de fond', () => {
  it('remplacerPhoto accepte un identifiant placé directement dans le dossier des réalisations', async () => {
    const { d, stockage } = monde()
    expect(await remplacerPhoto('toiture', { ...photo('x'), publicId: idR('chantier') }, d)).toEqual({ etat: 'ok' })
    expect((await choixDe(stockage, 'toiture'))?.publicId).toBe(idR('chantier'))
  })

  it('refuse hors_dossier : sous-dossier, autre espace, autre dossier, nom vide', async () => {
    const { d, stockage } = monde()
    for (const publicId of [idR('sous/dossier'), 'betapro/realisations/autre', 'betapro/autre/x', `${espace.dossierRealisations}/`, `${espace.dossierRealisations}x/a`]) {
      expect(await remplacerPhoto('toiture', { ...photo('x'), publicId }, d)).toEqual({ etat: 'refuse', raison: 'hors_dossier' })
    }
    expect(await choixDe(stockage, 'toiture')).toBeNull()
  })

  it('trop étroite : trop_petite', async () => {
    const { d } = monde()
    expect(await remplacerPhoto('heros', { ...photo('x'), publicId: idR('c'), largeur: 1000 }, d)).toEqual({ etat: 'refuse', raison: 'trop_petite' })
  })

  it('une réalisation quittée par un remplacement n’entre jamais dans aEffacer', async () => {
    const { d, stockage } = monde()
    await remplacerPhoto('toiture', { ...photo('x'), publicId: idR('r1') }, d)
    await remplacerPhoto('toiture', photo('b'), d)
    // r1 devient « avant », puis un nouveau remplacement la lâche : elle ne part pas à l'entretien.
    await remplacerPhoto('toiture', { ...photo('c'), publicId: idR('r2') }, d)
    await remplacerPhoto('toiture', photo('e'), d)
    const c = await choixDe(stockage, 'toiture')
    expect(c?.aEffacer.map((x) => x.publicId)).toEqual([id('b')])
    expect(c?.aEffacer.some((x) => x.publicId.startsWith(espace.dossierRealisations))).toBe(false)
  })

  it('« Revenir » depuis une réalisation : elle n’entre pas dans aEffacer', async () => {
    const { d, stockage } = monde()
    await remplacerPhoto('toiture', photo('a'), d)
    await remplacerPhoto('toiture', { ...photo('x'), publicId: idR('r1') }, d)
    await revenirPhotoAvant('toiture', d)
    const c = await choixDe(stockage, 'toiture')
    expect(c?.publicId).toBe(id('a'))
    expect(c?.aEffacer).toEqual([])
  })

  it('l’ancien « avant » d’une réalisation, remplacé, n’entre pas dans aEffacer', async () => {
    const { d, stockage } = monde()
    await remplacerPhoto('toiture', { ...photo('x'), publicId: idR('r1') }, d)
    await remplacerPhoto('toiture', photo('b'), d) // avant = r1
    await remplacerPhoto('toiture', photo('c'), d) // avant = b, r1 quitte l'« avant »
    expect((await choixDe(stockage, 'toiture'))?.aEffacer).toEqual([])
  })
})

describe('publicIdsUtilises et emplacementsDe', () => {
  const version = (publicId: string) => ({ publicId, alt: { fr: 'a', nl: 'a' } })
  const c = (publicId: string, avant: string | null = null): ChoixPhoto => ({
    ...version(publicId),
    altNlAVerifier: false,
    remplaceeLe: '2026-12-01T00:00:00Z',
    avant: avant ? { ...version(avant), remplaceeLe: '2026-12-01T00:00:00Z' } : null,
    aEffacer: [],
  })

  it('choix vide : aucun identifiant, aucun emplacement', () => {
    expect(publicIdsUtilises({})).toEqual(new Set())
    expect(emplacementsDe('x', {})).toEqual([])
  })

  it('publicIdsUtilises : photo actuelle et « photo d’avant » de chaque emplacement', () => {
    const ids = publicIdsUtilises({ toiture: c('a', 'b'), heros: c('d') })
    expect(ids).toEqual(new Set(['a', 'b', 'd']))
  })

  it('emplacementsDe : seulement la photo actuelle, dans l’ordre de GROUPES', () => {
    const choix = { toiture: c('a'), heros: c('a'), realisations: c('a'), carrelage: c('z', 'a') }
    expect(emplacementsDe('a', choix)).toEqual(['heros', 'realisations', 'toiture'])
  })
})
