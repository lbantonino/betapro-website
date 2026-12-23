import { beforeEach, describe, expect, it } from 'vitest'
import { stockageMemoire } from '@/lib/stockage'
import { limiteur } from '@/lib/anti-spam/limiteur'
import type { Message } from '@/lib/emails/envoi'
import type { Personne } from './personnes'
import { empreinte } from './jetons'
import {
  couperDepuisLien,
  couperTout,
  demanderLien,
  etatAcces,
  fermerSession,
  lireSession,
  nettoyerAcces,
  ouvrirSession,
  rouvrirAcces,
  type DependancesAcces,
} from './acces'

const CLIENT: Personne = { email: 'betaprosrl@hotmail.com', prenom: 'Salvatore', role: 'client' }
const DEV: Personne = { email: 'dev@example.com', prenom: 'Antonino', role: 'developpeur' }
const MINUTE = 60_000
const JOUR = 24 * 60 * MINUTE

let maintenant: Date
let messages: Message[]

function preparer(personnes: Personne[] = [CLIENT, DEV]): DependancesAcces {
  const s = stockageMemoire()
  const l = stockageMemoire()
  return {
    stockage: s,
    personnes,
    expediteur: { envoyer: async (m) => void messages.push(m) },
    limiteurIp: limiteur(l, ':admin-ip', 5),
    limiteurEmail: limiteur(l, ':admin-email', 3),
    verifierJeton: async () => true,
    maintenant: () => maintenant,
    attendre: async () => undefined,
    urlAdmin: 'https://site.test',
  }
}

const jetonDe = (m: Message) => m.texte.match(/admin\/lien#([A-Za-z0-9_-]{43})/)![1]
const jetonCoupure = (m: Message) => m.texte.match(/admin\/couper#([A-Za-z0-9_-]{43})/)![1]

/* Demande un lien pour l'adresse et rend le jeton du dernier e-mail. */
async function lienPour(email: string, d: DependancesAcces, ip: string | null = '1.1.1.1') {
  await demanderLien(email, 'ok', ip, d)
  return jetonDe(messages[messages.length - 1])
}

beforeEach(() => {
  maintenant = new Date('2026-12-20T10:00:00Z')
  messages = []
})

describe('demanderLien', () => {
  it('une adresse autorisée reçoit un lien, et le magasin ne garde que l’empreinte', async () => {
    const d = preparer()
    expect(await demanderLien(CLIENT.email, 'ok', '1.1.1.1', d)).toBe('message')
    expect(messages).toHaveLength(1)
    expect(messages[0].a).toBe('betaprosrl@hotmail.com')
    const jeton = jetonDe(messages[0])
    expect(await d.stockage.lister('jetons/')).toEqual(['jetons/' + empreinte(jeton)])
  })

  it('une adresse tapée avec majuscules et espaces est reconnue', async () => {
    const d = preparer()
    await demanderLien('  BetaproSRL@Hotmail.com ', 'ok', '1.1.1.1', d)
    expect(messages).toHaveLength(1)
    expect(messages[0].a).toBe('betaprosrl@hotmail.com')
  })

  it('une adresse inconnue ne reçoit rien et la réponse est la même', async () => {
    const d = preparer()
    expect(await demanderLien('inconnu@example.com', 'ok', '1.1.1.1', d)).toBe('message')
    expect(messages).toHaveLength(0)
  })

  /* Sinon, le temps mis par l'envoi de l'e-mail dirait qui a le droit d'entrer. */
  it.each([
    ['autorisée', CLIENT.email, async () => undefined],
    ['inconnue', 'inconnu@example.com', async () => undefined],
    ['autorisée dont l’envoi échoue', CLIENT.email, async () => Promise.reject(new Error('Brevo en panne'))],
  ])('une adresse %s reçoit sa réponse après le même délai', async (_, adresse, envoyer) => {
    const delais: number[] = []
    let finir = () => {}
    const d: DependancesAcces = {
      ...preparer(),
      expediteur: { envoyer },
      attendre: (ms) => new Promise((r) => {
        delais.push(ms)
        finir = r
      }),
    }
    let repondu = false
    const reponse = demanderLien(adresse, 'ok', '1.1.1.1', d)
      .catch(() => 'échec')
      .finally(() => (repondu = true))
    await new Promise((r) => setTimeout(r, 20))
    expect(repondu).toBe(false)
    finir()
    await reponse
    expect(delais).toEqual([1500])
  })

  it('Turnstile refusé : anti_spam, aucun e-mail', async () => {
    const d = { ...preparer(), verifierJeton: async () => false }
    expect(await demanderLien(CLIENT.email, 'x', '1.1.1.1', d)).toBe('anti_spam')
    expect(messages).toHaveLength(0)
  })

  it('quatrième demande de la même adresse dans l’heure : trop_de_demandes', async () => {
    const d = preparer()
    for (let i = 0; i < 3; i++) expect(await demanderLien(CLIENT.email, 'ok', `2.2.2.${i}`, d)).toBe('message')
    expect(await demanderLien(CLIENT.email, 'ok', '2.2.2.9', d)).toBe('trop_de_demandes')
    expect(messages).toHaveLength(3)
  })

  it('sixième demande de la même IP dans l’heure : trop_de_demandes', async () => {
    const d = preparer()
    for (let i = 0; i < 5; i++) expect(await demanderLien(`x${i}@example.com`, 'ok', '3.3.3.3', d)).toBe('message')
    expect(await demanderLien('x9@example.com', 'ok', '3.3.3.3', d)).toBe('trop_de_demandes')
  })
})

describe('ouvrirSession et lireSession', () => {
  it('ouvre la session dans les 15 minutes et prévient le développeur', async () => {
    const d = preparer()
    const jeton = await lienPour(CLIENT.email, d)
    maintenant = new Date(maintenant.getTime() + 14 * MINUTE)
    const r = await ouvrirSession(jeton, 'iPhone, Safari', d)
    if (!r.ok) throw new Error('session attendue')
    expect(r.cookie).toHaveLength(43)
    expect(r.expireLe.getTime()).toBe(maintenant.getTime() + 30 * JOUR)
    expect((await lireSession(r.cookie, d))?.personne).toEqual(CLIENT)
    const alerte = messages[messages.length - 1]
    expect(alerte.a).toBe(DEV.email)
    expect(alerte.texte).toContain('iPhone, Safari')
    expect(alerte.sujet).toContain(CLIENT.email)
    expect(alerte.texte).toMatch(/https:\/\/site\.test\/admin\/couper#[A-Za-z0-9_-]{43}/)
  })

  it('le même lien une deuxième fois est refusé', async () => {
    const d = preparer()
    const jeton = await lienPour(CLIENT.email, d)
    expect((await ouvrirSession(jeton, 'x', d)).ok).toBe(true)
    expect((await ouvrirSession(jeton, 'x', d)).ok).toBe(false)
  })

  it('le même lien ouvert deux fois au même instant ne donne qu’une session', async () => {
    const d = preparer()
    const jeton = await lienPour(CLIENT.email, d)
    const essais = await Promise.all([ouvrirSession(jeton, 'x', d), ouvrirSession(jeton, 'y', d)])
    expect(essais.filter((r) => r.ok)).toHaveLength(1)
    expect(await d.stockage.lister('sessions/')).toHaveLength(1)
  })

  it('la connexion du développeur est signalée elle aussi, avec son adresse', async () => {
    const d = preparer()
    await ouvrirSession(await lienPour(DEV.email, d), 'x', d)
    const alerte = messages[messages.length - 1]
    expect(alerte.a).toBe(DEV.email)
    expect(alerte.sujet).toContain(DEV.email)
  })

  it('le lien après 15 minutes et 1 seconde est refusé', async () => {
    const d = preparer()
    const jeton = await lienPour(CLIENT.email, d)
    maintenant = new Date(maintenant.getTime() + 15 * MINUTE + 1000)
    expect((await ouvrirSession(jeton, 'x', d)).ok).toBe(false)
  })

  it('un jeton de coupure ne connecte pas', async () => {
    const d = preparer()
    const jeton = await lienPour(CLIENT.email, d)
    await ouvrirSession(jeton, 'x', d)
    const coupure = jetonCoupure(messages[messages.length - 1])
    expect((await ouvrirSession(coupure, 'x', d)).ok).toBe(false)
  })

  it('un jeton inventé est refusé', async () => {
    expect((await ouvrirSession('inventé', 'x', preparer())).ok).toBe(false)
  })

  it('la session vaut 30 jours moins 1 seconde, puis plus rien à 30 jours', async () => {
    const d = preparer()
    const r = await ouvrirSession(await lienPour(CLIENT.email, d), 'x', d)
    if (!r.ok) throw new Error('session attendue')
    const debut = maintenant.getTime()
    maintenant = new Date(debut + 30 * JOUR - 1000)
    expect(await lireSession(r.cookie, d)).not.toBeNull()
    maintenant = new Date(debut + 30 * JOUR)
    expect(await lireSession(r.cookie, d)).toBeNull()
  })

  it('cookie absent ou inventé : null', async () => {
    const d = preparer()
    expect(await lireSession(undefined, d)).toBeNull()
    expect(await lireSession('inventé', d)).toBeNull()
  })

  it('une session dont la personne n’est plus autorisée est refusée', async () => {
    const d = preparer()
    const r = await ouvrirSession(await lienPour(CLIENT.email, d), 'x', d)
    if (!r.ok) throw new Error('session attendue')
    expect(await lireSession(r.cookie, { ...d, personnes: [DEV] })).toBeNull()
  })

  it('fermerSession : la session disparaît', async () => {
    const d = preparer()
    const r = await ouvrirSession(await lienPour(CLIENT.email, d), 'x', d)
    if (!r.ok) throw new Error('session attendue')
    await fermerSession(r.cookie, d)
    expect(await lireSession(r.cookie, d)).toBeNull()
    await fermerSession(undefined, d)
  })

  it('sans développeur à prévenir, personne n’entre, et le lien n’est pas gâché', async () => {
    const d = preparer([CLIENT])
    const jeton = await lienPour(CLIENT.email, d)
    await expect(ouvrirSession(jeton, 'x', d)).rejects.toThrow('ADMIN_DEV_EMAIL')
    expect(await d.stockage.lister('sessions/')).toEqual([])
    expect((await ouvrirSession(jeton, 'x', { ...d, personnes: [CLIENT, DEV] })).ok).toBe(true)
  })

  it('ni jeton ni identifiant de session ne sont gardés en clair', async () => {
    const d = preparer()
    const jeton = await lienPour(CLIENT.email, d)
    const r = await ouvrirSession(jeton, 'x', d)
    if (!r.ok) throw new Error('session attendue')
    const coupure = jetonCoupure(messages[messages.length - 1])
    for (const cle of await d.stockage.lister('')) {
      const contenu = cle + JSON.stringify(await d.stockage.lire(cle))
      for (const secret of [jeton, r.cookie, coupure]) expect(contenu).not.toContain(secret)
    }
  })
})

describe('couper et rouvrir', () => {
  it('couperTout efface les sessions et bloque le client, pas le développeur', async () => {
    const d = preparer()
    const r = await ouvrirSession(await lienPour(CLIENT.email, d), 'x', d)
    if (!r.ok) throw new Error('session attendue')
    const rDev = await ouvrirSession(await lienPour(DEV.email, d, '4.4.4.1'), 'x', d)
    if (!rDev.ok) throw new Error('session attendue')
    expect(await d.stockage.lister('sessions/')).toHaveLength(2)
    await couperTout(d)
    expect(await d.stockage.lister('sessions/')).toEqual([])
    expect(await lireSession(r.cookie, d)).toBeNull()
    expect(await lireSession(rDev.cookie, d)).toBeNull()
    expect((await etatAcces(d)).clientBloqueDepuis).toBe(maintenant.toISOString())
    messages = []
    expect(await demanderLien(CLIENT.email, 'ok', '4.4.4.4', d)).toBe('message')
    expect(messages).toHaveLength(0)
    expect(await demanderLien(DEV.email, 'ok', '4.4.4.5', d)).toBe('message')
    expect(messages).toHaveLength(1)
  })

  it('un lien envoyé avant la coupure n’ouvre plus de session pour le client', async () => {
    const d = preparer()
    const jeton = await lienPour(CLIENT.email, d)
    await couperTout(d)
    expect((await ouvrirSession(jeton, 'x', d)).ok).toBe(false)
  })

  it('le développeur garde son accès après la coupure', async () => {
    const d = preparer()
    const jeton = await lienPour(DEV.email, d)
    await couperTout(d)
    expect((await ouvrirSession(jeton, 'x', d)).ok).toBe(true)
  })

  it('le lien de l’alerte coupe tout, une fois, pendant 7 jours', async () => {
    const d = preparer()
    await ouvrirSession(await lienPour(CLIENT.email, d), 'x', d)
    const j1 = jetonCoupure(messages[messages.length - 1])
    expect(await couperDepuisLien(j1, d)).toBe(true)
    expect((await etatAcces(d)).clientBloqueDepuis).not.toBeNull()
    expect(await couperDepuisLien(j1, d)).toBe(false)

    await rouvrirAcces({ personne: DEV, creeeLe: '', expireLe: '' }, d)
    await ouvrirSession(await lienPour(CLIENT.email, d, '5.5.5.5'), 'y', d)
    const j2 = jetonCoupure(messages[messages.length - 1])
    maintenant = new Date(maintenant.getTime() + 7 * JOUR + 1000)
    expect(await couperDepuisLien(j2, d)).toBe(false)
    expect(await couperDepuisLien('inventé', d)).toBe(false)
  })

  it('une panne pendant la coupure : le client est déjà dehors, et le lien peut resservir', async () => {
    const d = preparer()
    const r = await ouvrirSession(await lienPour(CLIENT.email, d), 'x', d)
    if (!r.ok) throw new Error('session attendue')
    const lien = jetonCoupure(messages[messages.length - 1])
    const supprimer = d.stockage.supprimer
    d.stockage.supprimer = async (cle) => {
      if (cle.startsWith('sessions/')) throw new Error('panne')
      return supprimer(cle)
    }
    await expect(couperDepuisLien(lien, d)).rejects.toThrow('panne')
    expect(await lireSession(r.cookie, d)).toBeNull()

    d.stockage.supprimer = supprimer
    expect(await couperDepuisLien(lien, d)).toBe(true)
    expect(await d.stockage.lister('sessions/')).toEqual([])
    expect(await couperDepuisLien(lien, d)).toBe(false)
  })

  it('une session du client ouverte à l’instant de la coupure ne revit pas à la réouverture', async () => {
    const d = preparer()
    const rDev = await ouvrirSession(await lienPour(DEV.email, d), 'x', d)
    if (!rDev.ok) throw new Error('session attendue')
    await couperTout(d)
    const futur = new Date(maintenant.getTime() + JOUR).toISOString()
    await d.stockage.ecrire(`sessions/${empreinte('tardive')}`, { email: CLIENT.email, creeeLe: '', expireLe: futur })
    await d.stockage.ecrire(`sessions/${empreinte('dev')}`, { email: DEV.email, creeeLe: '', expireLe: futur })
    await rouvrirAcces({ personne: DEV, creeeLe: '', expireLe: '' }, d)
    expect(await lireSession('tardive', d)).toBeNull()
    expect(await lireSession('dev', d)).not.toBeNull()
  })

  it('un jeton de connexion ne coupe pas', async () => {
    const d = preparer()
    const jeton = await lienPour(CLIENT.email, d)
    expect(await couperDepuisLien(jeton, d)).toBe(false)
    expect((await etatAcces(d)).clientBloqueDepuis).toBeNull()
  })

  it('rouvrir : le développeur peut, le client non', async () => {
    const d = preparer()
    const r = await ouvrirSession(await lienPour(CLIENT.email, d), 'x', d)
    if (!r.ok) throw new Error('session attendue')
    await couperTout(d)
    await expect(rouvrirAcces({ personne: CLIENT, creeeLe: '', expireLe: '' }, d)).rejects.toThrow('interdit')
    expect((await etatAcces(d)).clientBloqueDepuis).not.toBeNull()
    await rouvrirAcces({ personne: DEV, creeeLe: '', expireLe: '' }, d)
    expect((await etatAcces(d)).clientBloqueDepuis).toBeNull()
    /* L'ancienne session ne doit pas revivre à la réouverture. */
    expect(await lireSession(r.cookie, d)).toBeNull()
  })
})

describe('nettoyerAcces', () => {
  it('efface un jeton et une session expirés, garde les valables, renvoie 2', async () => {
    const d = preparer()
    const passe = new Date(maintenant.getTime() - 1000).toISOString()
    const futur = new Date(maintenant.getTime() + JOUR).toISOString()
    await d.stockage.ecrire('jetons/vieux', { usage: 'connexion', email: CLIENT.email, expireLe: passe })
    await d.stockage.ecrire('jetons/frais', { usage: 'connexion', email: CLIENT.email, expireLe: futur })
    await d.stockage.ecrire('sessions/vieille', { email: CLIENT.email, creeeLe: passe, expireLe: passe })
    await d.stockage.ecrire('sessions/fraiche', { email: CLIENT.email, creeeLe: passe, expireLe: futur })
    expect(await nettoyerAcces(d)).toBe(2)
    expect(await d.stockage.lister('')).toEqual(['jetons/frais', 'sessions/fraiche'])
  })

  it('ne laisse rien d’un lien déjà servi, une fois sa durée passée', async () => {
    const d = preparer()
    await ouvrirSession(await lienPour(CLIENT.email, d), 'x', d)
    maintenant = new Date(maintenant.getTime() + 31 * JOUR)
    await nettoyerAcces(d)
    expect(await d.stockage.lister('')).toEqual([])
  })
})
