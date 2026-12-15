import { createHash } from 'node:crypto'
import type { StockageJson } from '@/lib/stockage'
import { partiesBruxelles } from '@/lib/temps'

export interface Limiteur {
  autoriser(ip: string | null, maintenant: Date): Promise<boolean>
}

/* Au plus `maxParHeure` demandes par heure et par adresse IP. L'adresse
   n'est jamais gardée en clair : seule une empreinte salée sert de clé. */
export function limiteur(s: StockageJson, sel: string, maxParHeure = 5): Limiteur {
  return {
    async autoriser(ip, maintenant) {
      const p = partiesBruxelles(maintenant)
      const heure = `${p.date.replaceAll('-', '')}${String(p.heure).padStart(2, '0')}`
      const empreinte = createHash('sha256')
        .update(sel + (ip ?? 'inconnue'))
        .digest('hex')
        .slice(0, 16)
      const cle = `limites/${heure}/${empreinte}`
      const compte = (await s.lire<number>(cle)) ?? 0
      if (compte >= maxParHeure) return false
      await s.ecrire(cle, compte + 1)
      return true
    },
  }
}
