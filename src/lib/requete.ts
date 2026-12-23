import { headers } from 'next/headers'
import { surNetlify } from './stockage'

/* Ce que les actions du site (formulaires publics) et celles de l'admin
   savent lire d'une requête : l'adresse IP, le sel des limiteurs et la clé
   secrète Turnstile. Un seul endroit, pour que les deux restent d'accord. */

/* La clé secrète de test de Cloudflare valide toujours : elle ne sert qu'en
   local, tant que les vraies clés Turnstile ne sont pas configurées. */
const TURNSTILE_SECRET_TEST = '1x0000000000000000000000000000000AA'

export async function ipClient(): Promise<string | null> {
  const h = await headers()
  return h.get('x-nf-client-connection-ip') ?? h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null
}

export function sel(): string {
  return process.env.SEL_IP || 'betapro'
}

export function secretTurnstile(): string {
  const cle = process.env.TURNSTILE_SECRET_KEY
  if (cle) return cle
  if (!surNetlify()) return TURNSTILE_SECRET_TEST
  /* En ligne, une clé oubliée ferme la porte au lieu de la laisser ouverte. */
  console.error('TURNSTILE_SECRET_KEY manque : toutes les demandes sont refusées.')
  return ''
}
