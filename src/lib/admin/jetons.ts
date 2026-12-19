import { createHash, randomBytes } from 'node:crypto'

/* Jeton aléatoire de 256 bits. Le serveur ne garde jamais le jeton lui-même,
   seulement son empreinte : une base de données lue par un tiers ne donne
   aucun lien ni aucune session utilisable. */
export function nouveauJeton(): string {
  return randomBytes(32).toString('base64url')
}

export function empreinte(jeton: string): string {
  return createHash('sha256').update(jeton).digest('hex')
}
