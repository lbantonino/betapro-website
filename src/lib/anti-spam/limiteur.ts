import { createHash } from 'node:crypto'
import type { StockageJson } from '@/lib/stockage'
import { partiesBruxelles } from '@/lib/temps'

export interface Limiteur {
  autoriser(ip: string | null, maintenant: Date): Promise<boolean>
}

/* Au plus `maxParHeure` demandes par heure et par adresse IP. L'adresse
   n'est jamais gardée en clair : seule une empreinte salée sert de clé.
   Chaque demande prend une place numérotée, qu'un seul appel peut prendre :
   cent demandes envoyées au même instant ne passent pas plus que cinq. */
export function limiteur(s: StockageJson, sel: string, maxParHeure = 5): Limiteur {
  return {
    async autoriser(ip, maintenant) {
      const p = partiesBruxelles(maintenant)
      const heure = `${p.date.replaceAll('-', '')}${String(p.heure).padStart(2, '0')}`
      const empreinte = createHash('sha256')
        .update(sel + (ip ?? 'inconnue'))
        .digest('hex')
        .slice(0, 16)
      for (let place = 1; place <= maxParHeure; place++) {
        if (await s.ecrireSiAbsent(`limites/${heure}/${empreinte}-${place}`, 1)) return true
      }
      return false
    },
  }
}
