'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import {
  couperDepuisLien,
  couperTout,
  demanderLien,
  fermerSession,
  ouvrirSession,
  rouvrirAcces,
} from '@/lib/admin/acces'
import { decrireAppareil } from '@/lib/admin/appareil'
import { avecSession } from '@/lib/admin/garde'
import {
  dependancesAcces,
  effacerCookie,
  lireCookie,
  poserCookie,
  sessionCourante,
} from '@/lib/admin/serveur'
import { ipClient } from '@/lib/requete'

/* Les actions des écrans de connexion. Aucune ne laisse remonter une
   exception : l'écran d'erreur de Next ne doit jamais s'afficher. Et jamais
   un jeton dans les journaux. Les redirect() restent hors des try/catch :
   ils fonctionnent en levant une exception que Next doit voir passer. */

export type ResultatDemande = { etat: 'message' | 'anti_spam' | 'trop_de_demandes' | 'erreur_technique' }
export type ResultatLien = { etat: 'expire' | 'erreur_technique' }
export type ResultatCoupure = { etat: 'coupe' | 'expire' | 'erreur_technique' }
export type ResultatEchec = { etat: 'session_expiree' | 'erreur_technique' }
export type ResultatReouverture = { etat: 'ok' | 'interdit' | 'session_expiree' | 'erreur_technique' }

const texte = (fd: FormData, nom: string) => {
  const v = fd.get(nom)
  return typeof v === 'string' ? v : ''
}

export async function demanderLienAction(_: unknown, fd: FormData): Promise<ResultatDemande> {
  try {
    const etat = await demanderLien(
      texte(fd, 'email'),
      texte(fd, 'cf-turnstile-response'),
      await ipClient(),
      dependancesAcces(),
    )
    return { etat }
  } catch (e) {
    /* Une panne d'envoi n'arrive que pour une adresse autorisée : l'annoncer
       révélerait qui a le droit d'entrer. Même réponse que d'habitude. */
    console.error('La demande de lien de connexion a échoué.', e)
    return { etat: 'message' }
  }
}

export async function ouvrirSessionAction(_: unknown, fd: FormData): Promise<ResultatLien> {
  try {
    const appareil = decrireAppareil((await headers()).get('user-agent'))
    const r = await ouvrirSession(texte(fd, 'jeton'), appareil, dependancesAcces())
    if (!r.ok) return { etat: 'expire' }
    await poserCookie(r.cookie, r.expireLe)
  } catch (e) {
    /* Pas d'alerte envoyée, pas de session : aucun cookie n'a été posé. */
    console.error("L'ouverture de la session a échoué.", e)
    return { etat: 'erreur_technique' }
  }
  redirect('/admin')
}

export async function couperDepuisLienAction(_: unknown, fd: FormData): Promise<ResultatCoupure> {
  try {
    const coupe = await couperDepuisLien(texte(fd, 'jeton'), dependancesAcces())
    return { etat: coupe ? 'coupe' : 'expire' }
  } catch (e) {
    console.error('La coupure depuis le lien a échoué.', e)
    return { etat: 'erreur_technique' }
  }
}

export async function deconnecterAction(): Promise<void> {
  try {
    await fermerSession(await lireCookie(), dependancesAcces())
  } catch (e) {
    console.error('La déconnexion a échoué.', e)
  } finally {
    /* Le cookie part même si le serveur n'a pas pu fermer la session : sans
       lui, l'appareil n'est plus connecté, l'écran ne ment pas. */
    try {
      await effacerCookie()
    } catch (e) {
      console.error("Le cookie n'a pas pu être effacé.", e)
    }
  }
  redirect('/admin/connexion')
}

/* Ne rend la main qu'en cas d'échec : sinon, redirection vers la connexion. */
export async function couperToutAction(): Promise<ResultatEchec> {
  let r: ResultatEchec | { etat: 'ok' }
  try {
    r = await avecSession(sessionCourante, async () => {
      await couperTout(dependancesAcces())
      await effacerCookie()
      return { etat: 'ok' as const }
    })
  } catch (e) {
    console.error('La coupure a échoué.', e)
    return { etat: 'erreur_technique' }
  }
  if (r.etat === 'ok') redirect('/admin/connexion')
  return r
}

export async function rouvrirAccesAction(): Promise<ResultatReouverture> {
  try {
    /* La session est relue ici : on ne croit jamais un objet venu du client. */
    return await avecSession(sessionCourante, async (session) => {
      if (session.personne.role !== 'developpeur') return { etat: 'interdit' as const }
      await rouvrirAcces(session, dependancesAcces())
      return { etat: 'ok' as const }
    })
  } catch (e) {
    console.error("La réouverture de l'accès a échoué.", e)
    return { etat: 'erreur_technique' }
  }
}
