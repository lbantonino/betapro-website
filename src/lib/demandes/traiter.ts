import type { Limiteur, Plafond } from '@/lib/anti-spam/limiteur'
import type { Expediteur } from '@/lib/emails/envoi'
import { emailConfirmationClient, emailNouvelleDemande } from '@/lib/emails/modeles'
import { joursProposes, momentsProposes } from '@/lib/rappel/jours'
import type { DepotDemandes } from './depot'
import type { CodeErreur, Demande } from './types'
import { validerDevis, validerRappel } from './validation'

export type Dependances = {
  depot: DepotDemandes
  expediteur: Expediteur
  limiteur: Limiteur
  /** Les accusés de réception du jour : ils partent vers n'importe quelle adresse. */
  plafondAccuses: Plafond
  verifierJeton(jeton: string, ip: string | null): Promise<boolean>
  maintenant(): Date
  emailSalvatore: string
  liensPhotos(ids: string[]): string[]
}

export type Resultat =
  | { etat: 'succes' }
  | { etat: 'erreurs'; erreurs: Record<string, CodeErreur> }
  | { etat: 'refuse'; raison: 'anti_spam' | 'trop_de_demandes' | 'erreur_technique' }

const SUCCES: Resultat = { etat: 'succes' }
export const ERREUR_TECHNIQUE: Resultat = { etat: 'refuse', raison: 'erreur_technique' }

/* Une panne (stockage, réseau) ne doit jamais faire planter la page : le
   visiteur garde sa saisie et reçoit un message avec le téléphone. */
async function sansPlantage(traitement: () => Promise<Resultat>): Promise<Resultat> {
  try {
    return await traitement()
  } catch (e) {
    console.error('Demande non traitée, erreur technique.', e)
    return ERREUR_TECHNIQUE
  }
}

/* Le cœur d'une demande, dans cet ordre : piège à robots, validation,
   disponibilité du rappel, Turnstile, limite par adresse IP, doublon,
   enregistrement, e-mails. Une demande enregistrée est un succès pour le
   client, même si un e-mail ne part pas : l'erreur est journalisée, et la
   demande marquée pour que la relance renvoie l'e-mail à Salvatore. */
async function traiter(
  entree: Record<string, unknown>,
  ip: string | null,
  deps: Dependances,
  preparer: () => { ok: true; demande: Demande } | { ok: false; erreurs: Record<string, CodeErreur> },
): Promise<Resultat> {
  if (typeof entree.site_web === 'string' && entree.site_web.trim() !== '') return SUCCES

  const preparation = preparer()
  if (!preparation.ok) return { etat: 'erreurs', erreurs: preparation.erreurs }
  const { demande } = preparation

  const jeton = typeof entree['cf-turnstile-response'] === 'string' ? entree['cf-turnstile-response'] : ''
  if (!(await deps.verifierJeton(jeton, ip))) return { etat: 'refuse', raison: 'anti_spam' }

  if (!(await deps.limiteur.autoriser(ip, deps.maintenant()))) return { etat: 'refuse', raison: 'trop_de_demandes' }

  if (await deps.depot.lire(demande.id)) return SUCCES

  await deps.depot.enregistrer(demande)

  try {
    await deps.expediteur.envoyer(
      emailNouvelleDemande(demande, deps.emailSalvatore, demande.type === 'devis' ? deps.liensPhotos(demande.photos) : []),
    )
  } catch (e) {
    console.error(`E-mail à Salvatore non envoyé pour la demande ${demande.id}, relance prévue.`, e)
    await deps.depot
      .enregistrer({ ...demande, emailEnAttente: true })
      .catch((err) => console.error(`Demande ${demande.id} non marquée pour la relance.`, err))
  }

  const confirmation = emailConfirmationClient(demande)
  if (confirmation) {
    try {
      if (await deps.plafondAccuses.autoriser(deps.maintenant())) await deps.expediteur.envoyer(confirmation)
      else console.warn(`Plafond du jour atteint : pas d'accusé de réception pour la demande ${demande.id}.`)
    } catch (e) {
      console.error(`Accusé de réception non envoyé pour la demande ${demande.id}`, e)
    }
  }
  return SUCCES
}

export function traiterDemandeRappel(
  entree: Record<string, unknown>,
  ip: string | null,
  deps: Dependances,
): Promise<Resultat> {
  return sansPlantage(() => traiter(entree, ip, deps, () => {
    const v = validerRappel(entree)
    if (!v.ok) return v
    const maintenant = deps.maintenant()
    if (!joursProposes(maintenant).includes(v.donnees.jour)) return { ok: false, erreurs: { jour: 'jour_indisponible' } }
    if (!momentsProposes(v.donnees.jour, maintenant).includes(v.donnees.moment)) {
      return { ok: false, erreurs: { moment: 'jour_indisponible' } }
    }
    return {
      ok: true,
      demande: { ...v.donnees, type: 'rappel', statut: 'nouvelle', recueLe: maintenant.toISOString() },
    }
  }))
}

export function traiterDemandeDevis(
  entree: Record<string, unknown>,
  ip: string | null,
  deps: Dependances,
): Promise<Resultat> {
  return sansPlantage(() => traiter(entree, ip, deps, () => {
    const v = validerDevis(entree)
    if (!v.ok) return v
    return {
      ok: true,
      demande: { ...v.donnees, type: 'devis', statut: 'nouvelle', recueLe: deps.maintenant().toISOString() },
    }
  }))
}
