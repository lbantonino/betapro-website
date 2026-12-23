import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { limiteur } from '@/lib/anti-spam/limiteur'
import { verifierTurnstile } from '@/lib/anti-spam/turnstile'
import { expediteurParDefaut } from '@/lib/emails/envoi'
import { secretTurnstile, sel } from '@/lib/requete'
import { urlAdmin } from '@/lib/site'
import { stockageParDefaut } from '@/lib/stockage'
import { lireSession, type DependancesAcces, type Session } from './acces'
import { espaceAdmin } from './espace'
import { personnesAutorisees } from './personnes'

/* Le côté serveur de l'admin : la fabrique des dépendances de acces.ts et la
   lecture du cookie de session. Les liens des e-mails partent toujours de
   urlAdmin() (l'adresse de ce déploiement, aperçu compris), jamais de
   l'en-tête Host de la requête. */

const NOM_COOKIE = 'betapro_admin'

export function dependancesAcces(): DependancesAcces {
  const limites = stockageParDefaut(espaceAdmin().magasinLimites)
  return {
    stockage: stockageParDefaut(espaceAdmin().magasin),
    personnes: personnesAutorisees(),
    expediteur: expediteurParDefaut(),
    limiteurIp: limiteur(limites, `${sel()}:admin-ip`, 5),
    limiteurEmail: limiteur(limites, `${sel()}:admin-email`, 3),
    verifierJeton: (jeton, ip) => verifierTurnstile(jeton, ip, secretTurnstile()),
    maintenant: () => new Date(),
    attendre: (ms) => new Promise((r) => setTimeout(r, ms)),
    urlAdmin: urlAdmin(),
  }
}

/* Le gabarit de l'espace et la page demandent la session dans le même
   affichage : cache() ne la lit qu'une fois. Il ne garde rien d'une requête à
   l'autre, et une action (hors affichage) la relit toujours. */
export const sessionCourante = cache(async (): Promise<Session | null> => {
  const cookie = (await cookies()).get(NOM_COOKIE)?.value
  return lireSession(cookie, dependancesAcces())
})

export async function exigerSession(): Promise<Session> {
  const session = await sessionCourante()
  if (!session) redirect('/admin/connexion')
  return session
}

export async function lireCookie(): Promise<string | undefined> {
  return (await cookies()).get(NOM_COOKIE)?.value
}

export async function poserCookie(valeur: string, expireLe: Date): Promise<void> {
  ;(await cookies()).set(NOM_COOKIE, valeur, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/admin',
    secure: process.env.NODE_ENV === 'production',
    expires: expireLe,
  })
}

export async function effacerCookie(): Promise<void> {
  /* Même chemin que le cookie posé, sinon le navigateur ne l'efface pas. */
  ;(await cookies()).set(NOM_COOKIE, '', { path: '/admin', maxAge: 0 })
}
