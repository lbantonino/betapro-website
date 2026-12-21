import { unstable_cache } from 'next/cache'
import { COORDONNEES_PAR_DEFAUT, type Coordonnees } from '@/content/entreprise'
import { espaceAdmin } from '../admin/espace'
import { stockageParDefaut } from '../stockage'
import { lireCoordonnees } from './magasin'

/* Les coordonnées que lit tout le site : celles du client, sinon celles par
   défaut. Mises en cache une heure, avec l'étiquette « coordonnees » pour les
   rafraîchir depuis l'admin. Un échec de lecture n'est pas mis en cache. */
const coordonneesEnCache = unstable_cache(
  async (): Promise<Coordonnees> => {
    const c = await lireCoordonnees(stockageParDefaut(espaceAdmin().magasin))
    if (!c) return COORDONNEES_PAR_DEFAUT
    return {
      telephoneE164: c.telephoneE164,
      whatsappE164: c.whatsappE164,
      email: c.email,
      adresse: c.adresse,
      codePostal: c.codePostal,
      commune: c.commune,
      horaires: c.horaires,
    }
  },
  ['coordonnees'],
  { tags: ['coordonnees'], revalidate: 3600 },
)

/* Jamais d'erreur vers la page : sans lecture possible, le site garde les
   coordonnées par défaut. */
export async function coordonneesDuSite(): Promise<Coordonnees> {
  try {
    return await coordonneesEnCache()
  } catch (e) {
    console.warn('Les coordonnées enregistrées ne sont pas lisibles : coordonnées par défaut.', e)
    return COORDONNEES_PAR_DEFAUT
  }
}
