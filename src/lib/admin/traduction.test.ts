import { afterEach, describe, expect, it, vi } from 'vitest'
import { stockageMemoire } from '../stockage'
import type { Expediteur, Message } from '../emails/envoi'
import { traducteurDeepl, traduireVersNl, traductionEpuisee, type Traducteur } from './traduction'

type Appel = { url: string; init?: RequestInit }
function faux(reponses: Array<Response | Error>) {
  const appels: Appel[] = []
  const fetcher = async (url: string, init?: RequestInit) => {
    appels.push({ url, init })
    const r = reponses.shift()
    if (!r) throw new Error('plus de réponse prévue')
    if (r instanceof Error) throw r
    return r
  }
  return { fetcher, appels }
}
const json = (corps: unknown, status = 200) => new Response(JSON.stringify(corps), { status })

describe('traducteurDeepl', () => {
  it('choisit l’adresse selon la clé et envoie l’en-tête', async () => {
    const a = faux([json({ translations: [{ text: 'x' }] }), json({ translations: [{ text: 'x' }] })])
    await traducteurDeepl('abc:fx', a.fetcher).traduire(['x'])
    await traducteurDeepl('abc', a.fetcher).traduire(['x'])
    expect(a.appels[0].url).toBe('https://api-free.deepl.com/v2/translate')
    expect(a.appels[1].url).toBe('https://api.deepl.com/v2/translate')
    expect((a.appels[1].init?.headers as Record<string, string>).Authorization).toBe('DeepL-Auth-Key abc')
    expect(JSON.parse(a.appels[1].init?.body as string)).toEqual({ text: ['x'], source_lang: 'FR', target_lang: 'NL' })
  })
  it('rend les textes traduits', async () => {
    const a = faux([json({ translations: [{ text: 'Open keuken' }] })])
    expect(await traducteurDeepl('abc', a.fetcher).traduire(['Cuisine ouverte'])).toEqual({ etat: 'ok', textes: ['Open keuken'] })
  })
  it('456 = quota', async () => {
    const a = faux([json({}, 456)])
    expect(await traducteurDeepl('abc', a.fetcher).traduire(['x'])).toEqual({ etat: 'quota' })
  })
  it('500, réseau et délai dépassé = panne', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const a = faux([json({}, 500), new TypeError('réseau'), new DOMException('trop long', 'AbortError')])
    const t = traducteurDeepl('abc', a.fetcher)
    expect(await t.traduire(['x'])).toEqual({ etat: 'panne' })
    expect(await t.traduire(['x'])).toEqual({ etat: 'panne' })
    expect(await t.traduire(['x'])).toEqual({ etat: 'panne' })
  })
  it('une panne est notée dans le journal avec son seul statut HTTP, jamais la clé', async () => {
    const erreur = vi.spyOn(console, 'error').mockImplementation(() => {})
    const a = faux([json({}, 403), json({}, 503), new DOMException('trop long', 'TimeoutError')])
    const t = traducteurDeepl('cle-secrete-123:fx', a.fetcher)
    expect(await t.traduire(['x'])).toEqual({ etat: 'panne' })
    expect(await t.traduire(['x'])).toEqual({ etat: 'panne' })
    expect(await t.traduire(['x'])).toEqual({ etat: 'panne' })
    expect(erreur).toHaveBeenCalledTimes(3)
    expect(String(erreur.mock.calls[0][0])).toContain('403')
    expect(String(erreur.mock.calls[1][0])).toContain('503')
    expect(String(erreur.mock.calls[2][0])).toContain('TimeoutError')
    expect(JSON.stringify(erreur.mock.calls)).not.toContain('cle-secrete-123')
    erreur.mockRestore()
  })
  it('le quota épuisé (456) n’est pas une panne à noter', async () => {
    const erreur = vi.spyOn(console, 'error').mockImplementation(() => {})
    const a = faux([json({}, 456)])
    expect(await traducteurDeepl('abc', a.fetcher).traduire(['x'])).toEqual({ etat: 'quota' })
    expect(erreur).not.toHaveBeenCalled()
    erreur.mockRestore()
  })
  it('lit l’usage, ou rend null en cas d’erreur', async () => {
    const a = faux([json({ character_count: 12, character_limit: 100 }), json({}, 403)])
    const t = traducteurDeepl('abc:fx', a.fetcher)
    expect(await t.usage()).toEqual({ utilises: 12, limite: 100 })
    expect(a.appels[0].url).toBe('https://api-free.deepl.com/v2/usage')
    expect(await t.usage()).toBeNull()
  })
})

function montage(traducteur: Traducteur | null) {
  const envoyes: Message[] = []
  const expediteur: Expediteur = { async envoyer(m) { envoyes.push(m) } }
  const stockage = stockageMemoire()
  return { d: { traducteur, stockage, expediteur, emailDeveloppeur: 'dev@exemple.be' }, envoyes, stockage }
}
function traducteurFaux(
  reponse: Awaited<ReturnType<Traducteur['traduire']>>,
  usage: Awaited<ReturnType<Traducteur['usage']>> = { utilises: 10, limite: 1_000_000 },
) {
  const traduire = vi.fn<Traducteur['traduire']>(async () => reponse)
  return { traduire, usage: vi.fn<Traducteur['usage']>(async () => usage) } satisfies Traducteur
}

afterEach(() => vi.restoreAllMocks())

describe('traduireVersNl', () => {
  it('n’envoie pas les textes vides', async () => {
    const t = traducteurFaux({ etat: 'ok', textes: ['Keuken'] })
    const { d } = montage(t)
    expect(await traduireVersNl(['Cuisine', ''], d)).toEqual({ etat: 'traduit', textes: ['Keuken', ''], aVerifier: false })
    expect(t.traduire).toHaveBeenCalledWith(['Cuisine'])
  })
  it('panne : reprend le français, à vérifier', async () => {
    const { d } = montage(traducteurFaux({ etat: 'panne' }))
    expect(await traduireVersNl(['Cuisine'], d)).toEqual({ etat: 'traduit', textes: ['Cuisine'], aVerifier: true })
  })
  it('sans traducteur : reprend le français, à vérifier', async () => {
    const { d } = montage(null)
    expect(await traduireVersNl(['Cuisine'], d)).toEqual({ etat: 'traduit', textes: ['Cuisine'], aVerifier: true })
  })
  it('quota : épuisé, puis plus aucun appel', async () => {
    const t = traducteurFaux({ etat: 'quota' })
    const { d } = montage(t)
    expect(await traduireVersNl(['Cuisine'], d)).toEqual({ etat: 'epuise' })
    expect(await traductionEpuisee(d)).toBe(true)
    expect(await traduireVersNl(['Salle de bain'], d)).toEqual({ etat: 'epuise' })
    expect(t.traduire).toHaveBeenCalledTimes(1)
  })
  it('90 % : un seul e-mail vers le développeur', async () => {
    const t = traducteurFaux({ etat: 'ok', textes: ['Keuken'] }, { utilises: 900_000, limite: 1_000_000 })
    const { d, envoyes } = montage(t)
    await traduireVersNl(['Cuisine'], d)
    await traduireVersNl(['Cuisine'], d)
    expect(envoyes).toHaveLength(1)
    expect(envoyes[0].a).toBe('dev@exemple.be')
    expect(await traductionEpuisee(d)).toBe(false)
  })
  it('100 % : la traduction aboutit, puis le quota est épuisé', async () => {
    const t = traducteurFaux({ etat: 'ok', textes: ['Keuken'] }, { utilises: 1_000_000, limite: 1_000_000 })
    const { d } = montage(t)
    expect(await traduireVersNl(['Cuisine'], d)).toEqual({ etat: 'traduit', textes: ['Keuken'], aVerifier: false })
    expect(await traductionEpuisee(d)).toBe(true)
  })
  it('une erreur d’usage ou d’e-mail ne casse pas la traduction ; l’alerte sera retentée', async () => {
    const erreur = vi.spyOn(console, 'error').mockImplementation(() => {})
    const t = traducteurFaux({ etat: 'ok', textes: ['Keuken'] }, { utilises: 950_000, limite: 1_000_000 })
    const m = montage(t)
    m.d.expediteur = { async envoyer() { throw new Error('Brevo en panne') } }
    expect(await traduireVersNl(['Cuisine'], m.d)).toEqual({ etat: 'traduit', textes: ['Keuken'], aVerifier: false })
    expect((await m.stockage.lire<{ alerte90: boolean }>('traduction/etat'))?.alerte90 ?? false).toBe(false)
    t.usage.mockRejectedValueOnce(new Error('usage KO'))
    expect(await traduireVersNl(['Cuisine'], m.d)).toEqual({ etat: 'traduit', textes: ['Keuken'], aVerifier: false })
    expect(erreur).toHaveBeenCalledTimes(2)
  })
  it('ne laisse jamais la clé dans les erreurs ni les journaux', async () => {
    const a = faux([json({}, 403)])
    const erreur = vi.spyOn(console, 'error').mockImplementation(() => {})
    await traducteurDeepl('secret-123', a.fetcher).usage()
    expect(JSON.stringify(erreur.mock.calls)).not.toContain('secret-123')
  })
})
