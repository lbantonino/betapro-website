import type { StockageJson } from '@/lib/stockage'
import type { Limiteur } from '@/lib/anti-spam/limiteur'
import type { Expediteur } from '@/lib/emails/envoi'
import { emailAlerteConnexion, emailLienConnexion } from './emails'
import { empreinte, nouveauJeton } from './jetons'
import { normaliserEmail, trouverPersonne, type Personne } from './personnes'

/* La connexion par lien e-mail, les sessions et la coupure d'urgence.
   Tout passe par des dépendances injectées : le module ne connaît ni Next,
   ni le réseau. Le magasin ne garde que des empreintes : jamais un jeton
   ni un identifiant de session en clair. */

const MINUTE = 60_000
const DUREE_LIEN = 15 * MINUTE
const DUREE_LIEN_COUPURE = 7 * 24 * 60 * MINUTE
const DUREE_SESSION = 30 * 24 * 60 * MINUTE
/* Plus long que l'envoi d'un e-mail par Brevo (environ une demi-seconde). */
const DELAI_REPONSE = 1500

export type DependancesAcces = {
  stockage: StockageJson
  personnes: Personne[]
  expediteur: Expediteur
  limiteurIp: Limiteur
  limiteurEmail: Limiteur
  verifierJeton(jeton: string, ip: string | null): Promise<boolean> // Turnstile
  maintenant: () => Date
  attendre(ms: number): Promise<void>
  urlAdmin: string
}

export type Session = { personne: Personne; creeeLe: string; expireLe: string }

type Jeton = { usage: 'connexion' | 'coupure'; email: string; expireLe: string }
type SessionStockee = { email: string; creeeLe: string; expireLe: string }

const CLE_BLOCAGE = 'acces/blocage'

/* Un jeton ou une session vaut jusqu'à l'instant d'expiration exclu. */
const expire = (expireLe: string, d: DependancesAcces) => d.maintenant().getTime() >= new Date(expireLe).getTime()

async function creerJeton(usage: Jeton['usage'], email: string, duree: number, d: DependancesAcces): Promise<string> {
  const jeton = nouveauJeton()
  const valeur: Jeton = { usage, email, expireLe: new Date(d.maintenant().getTime() + duree).toISOString() }
  await d.stockage.ecrire(`jetons/${empreinte(jeton)}`, valeur)
  return jeton
}

/* Lit un jeton du bon usage, le note comme servi et l'efface (il ne sert
   qu'une fois), puis le rend seulement s'il n'a pas expiré. Deux demandes au
   même instant liraient toutes les deux le jeton : une seule peut le noter. */
async function consommerJeton(jeton: string, usage: Jeton['usage'], d: DependancesAcces): Promise<Jeton | null> {
  const cle = `jetons/${empreinte(jeton)}`
  const valeur = await d.stockage.lire<Jeton>(cle)
  if (!valeur || valeur.usage !== usage) return null
  const premier = await d.stockage.ecrireSiAbsent(`servis/${empreinte(jeton)}`, { expireLe: valeur.expireLe })
  if (!premier) return null
  await d.stockage.supprimer(cle)
  return expire(valeur.expireLe, d) ? null : valeur
}

async function clientBloque(d: DependancesAcces): Promise<boolean> {
  return (await d.stockage.lire(CLE_BLOCAGE)) !== null
}

/* Envoie un lien à cette adresse si elle a le droit d'entrer, sinon rien. */
async function envoyerLien(adresse: string, d: DependancesAcces): Promise<void> {
  const personne = trouverPersonne(adresse, d.personnes)
  if (!personne) return
  if (personne.role === 'client' && (await clientBloque(d))) return

  const jeton = await creerJeton('connexion', personne.email, DUREE_LIEN, d)
  await d.expediteur.envoyer(
    emailLienConnexion(personne.email, personne.prenom, `${d.urlAdmin}/admin/lien#${jeton}`, d.maintenant()),
  )
}

export async function demanderLien(
  email: string,
  jetonTurnstile: string,
  ip: string | null,
  d: DependancesAcces,
): Promise<'message' | 'anti_spam' | 'trop_de_demandes'> {
  if (!(await d.verifierJeton(jetonTurnstile, ip))) return 'anti_spam'
  if (!(await d.limiteurIp.autoriser(ip, d.maintenant()))) return 'trop_de_demandes'
  const adresse = normaliserEmail(email)
  if (!(await d.limiteurEmail.autoriser(adresse, d.maintenant()))) return 'trop_de_demandes'

  /* Même réponse, et après le même délai, pour une adresse inconnue, autorisée
     ou bloquée : ni le texte ni l'attente ne révèlent qui a le droit d'entrer. */
  const delai = d.attendre(DELAI_REPONSE)
  try {
    await envoyerLien(adresse, d)
  } finally {
    await delai
  }
  return 'message'
}

export async function ouvrirSession(
  jeton: string,
  appareil: string,
  d: DependancesAcces,
): Promise<{ ok: true; cookie: string; expireLe: Date } | { ok: false }> {
  /* Chaque connexion se signale : sans personne à prévenir, la porte reste fermée. */
  const dev = d.personnes.find((p) => p.role === 'developpeur')
  if (!dev) throw new Error('ADMIN_DEV_EMAIL ou ADMIN_DEV_PRENOM manque : aucune connexion sans alerte.')

  const valeur = await consommerJeton(jeton, 'connexion', d)
  if (!valeur) return { ok: false }
  const personne = trouverPersonne(valeur.email, d.personnes)
  if (!personne) return { ok: false }
  /* Un lien envoyé avant la coupure ne doit pas rouvrir la porte. */
  if (personne.role === 'client' && (await clientBloque(d))) return { ok: false }

  const cree = d.maintenant()
  const expireLe = new Date(cree.getTime() + DUREE_SESSION)
  const cookie = nouveauJeton()
  const session: SessionStockee = { email: personne.email, creeeLe: cree.toISOString(), expireLe: expireLe.toISOString() }
  await d.stockage.ecrire(`sessions/${empreinte(cookie)}`, session)

  const coupure = await creerJeton('coupure', dev.email, DUREE_LIEN_COUPURE, d)
  await d.expediteur.envoyer(
    emailAlerteConnexion(dev.email, {
      prenom: personne.prenom,
      adresse: personne.email,
      quand: cree,
      appareil,
      lienCouper: `${d.urlAdmin}/admin/couper#${coupure}`,
    }),
  )
  return { ok: true, cookie, expireLe }
}

export async function lireSession(cookie: string | undefined, d: DependancesAcces): Promise<Session | null> {
  if (!cookie) return null
  const s = await d.stockage.lire<SessionStockee>(`sessions/${empreinte(cookie)}`)
  if (!s || expire(s.expireLe, d)) return null
  const personne = trouverPersonne(s.email, d.personnes)
  if (!personne) return null
  /* Une session ouverte avant la coupure ne survit pas non plus. */
  if (personne.role === 'client' && (await clientBloque(d))) return null
  return { personne, creeeLe: s.creeeLe, expireLe: s.expireLe }
}

export async function fermerSession(cookie: string | undefined, d: DependancesAcces): Promise<void> {
  if (!cookie) return
  await d.stockage.supprimer(`sessions/${empreinte(cookie)}`)
}

/* Bloque l'adresse cliente (ses liens et ses sessions), puis efface toutes
   les sessions, celle du développeur aussi : il se reconnecte par un lien. Le
   blocage d'abord : si l'effacement s'arrête en route, le client est déjà dehors. */
export async function couperTout(d: DependancesAcces): Promise<void> {
  await d.stockage.ecrire(CLE_BLOCAGE, { depuis: d.maintenant().toISOString() })
  for (const cle of await d.stockage.lister('sessions/')) await d.stockage.supprimer(cle)
}

/* Le lien n'est consommé qu'une fois tout coupé : après une panne, il resert. */
export async function couperDepuisLien(jeton: string, d: DependancesAcces): Promise<boolean> {
  const valeur = await d.stockage.lire<Jeton>(`jetons/${empreinte(jeton)}`)
  if (!valeur || valeur.usage !== 'coupure' || expire(valeur.expireLe, d)) return false
  await couperTout(d)
  await consommerJeton(jeton, 'coupure', d)
  return true
}

export async function etatAcces(d: DependancesAcces): Promise<{ clientBloqueDepuis: string | null }> {
  const b = await d.stockage.lire<{ depuis: string }>(CLE_BLOCAGE)
  return { clientBloqueDepuis: b?.depuis ?? null }
}

export async function rouvrirAcces(s: Session, d: DependancesAcces): Promise<void> {
  if (s.personne.role !== 'developpeur') throw new Error('interdit')
  /* Une session du client ouverte à l'instant de la coupure a pu échapper à
     l'effacement : elle ne doit pas revivre maintenant. */
  for (const cle of await d.stockage.lister('sessions/')) {
    const session = await d.stockage.lire<SessionStockee>(cle)
    const personne = session && trouverPersonne(session.email, d.personnes)
    if (personne?.role !== 'developpeur') await d.stockage.supprimer(cle)
  }
  await d.stockage.supprimer(CLE_BLOCAGE)
}

/* Efface les jetons, les marques des jetons servis et les sessions, une fois
   expirés ; rend leur nombre. */
export async function nettoyerAcces(d: DependancesAcces): Promise<number> {
  let efface = 0
  for (const prefixe of ['jetons/', 'servis/', 'sessions/']) {
    for (const cle of await d.stockage.lister(prefixe)) {
      const v = await d.stockage.lire<{ expireLe: string }>(cle)
      if (v && !expire(v.expireLe, d)) continue
      await d.stockage.supprimer(cle)
      efface++
    }
  }
  return efface
}
