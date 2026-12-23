import { FormulaireCoordonneesReel } from '@/components/admin/FormulaireCoordonneesReel'
import { COORDONNEES_PAR_DEFAUT } from '@/content/entreprise'
import { dependancesCoordonnees, dependancesTraduction } from '@/lib/admin/dependances'
import { retourVers } from '@/lib/admin/ecrans'
import { exigerSession } from '@/lib/admin/serveur'
import { traductionEpuisee } from '@/lib/admin/traduction'
import { lireCoordonnees } from '@/lib/coordonnees/magasin'

/* « Mes coordonnées », lues à neuf à chaque visite (jamais par le cache du
   site public). Sans valeur enregistrée, ou si la lecture échoue, le formulaire
   part des coordonnées par défaut. Après un enregistrement, Next refait la page dans
   la réponse de l'action : le formulaire reste monté et suit les nouvelles valeurs.
   ?retour=contact quand on vient de l'écran Contact ; sinon, retour au menu. */
export default async function PageCoordonnees({ searchParams }: { searchParams: Promise<{ retour?: string | string[] }> }) {
  await exigerSession()
  const retour = retourVers((await searchParams).retour, 'menu')
  let enregistrees = null
  try {
    enregistrees = await lireCoordonnees(dependancesCoordonnees().stockage)
  } catch (e) {
    console.error('Les coordonnées enregistrées ne peuvent pas être lues pour l’admin.', e)
  }
  const { horairesNlAVerifier, ...c } = enregistrees ?? { ...COORDONNEES_PAR_DEFAUT, horairesNlAVerifier: false }
  return (
    <FormulaireCoordonneesReel
      actuelles={{
        telephoneE164: c.telephoneE164,
        whatsappE164: c.whatsappE164,
        email: c.email,
        adresse: c.adresse,
        codePostal: c.codePostal,
        commune: c.commune,
        horaires: c.horaires,
        horairesNlAVerifier,
      }}
      traductionEpuisee={await traductionEpuisee(dependancesTraduction())}
      retour={retour}
    />
  )
}
