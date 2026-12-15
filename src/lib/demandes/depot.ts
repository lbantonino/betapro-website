import type { StockageJson } from '@/lib/stockage'
import type { Demande } from './types'

export interface DepotDemandes {
  lire(id: string): Promise<Demande | null>
  enregistrer(d: Demande): Promise<void>
  lister(): Promise<Demande[]>
  supprimer(id: string): Promise<void>
}

const PREFIXE = 'demandes/'

export function depotDemandes(s: StockageJson): DepotDemandes {
  return {
    lire: (id) => s.lire<Demande>(`${PREFIXE}${id}`),
    enregistrer: (d) => s.ecrire(`${PREFIXE}${d.id}`, d),
    async lister() {
      const cles = await s.lister(PREFIXE)
      const demandes = await Promise.all(cles.map((c) => s.lire<Demande>(c)))
      return demandes.filter((d): d is Demande => d !== null)
    },
    supprimer: (id) => s.supprimer(`${PREFIXE}${id}`),
  }
}
