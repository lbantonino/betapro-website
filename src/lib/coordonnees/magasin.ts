import type { Coordonnees } from '@/content/entreprise'
import type { StockageJson } from '../stockage'

/* Les coordonnées enregistrées par le client, sous une seule clé du magasin.
   « horairesNlAVerifier » : le néerlandais des horaires est une traduction
   automatique que le client n'a pas encore relue. Sans valeur enregistrée, le
   site garde COORDONNEES_PAR_DEFAUT. Aucun code serveur de Next ici. */
export const CLE_COORDONNEES = 'coordonnees'

export type CoordonneesEnregistrees = Coordonnees & { horairesNlAVerifier: boolean; modifieLe: string }

export async function lireCoordonnees(s: StockageJson): Promise<CoordonneesEnregistrees | null> {
  return s.lire<CoordonneesEnregistrees>(CLE_COORDONNEES)
}
