import type { Limiteur } from '@/lib/anti-spam/limiteur'
import type { Expediteur, Message } from '@/lib/emails/envoi'
import { emailConfirmationClient, emailNouvelleDemande } from '@/lib/emails/modeles'
import { joursProposes, momentsProposes } from '@/lib/rappel/jours'
import type { DepotDemandes } from './depot'
import type { CodeErreur, Demande } from './types'
import { validerDevis, validerRappel } from './validation'

export type Dependances = {
  depot: DepotDemandes
  expediteur: Expediteur
  limiteur: Limiteur
  verifierJeton(jeton: string, ip: string | null): Promise<boolean>
  maintenant(): Date
  emailSalvatore: string
  liensPhotos(ids: string[]): string[]
}

export type Resultat =
  | { etat: 'succes' }
  | { etat: 'erreurs'; erreurs: Record<string, CodeErreur> }
  | { etat: 'refuse'; raison: 'anti_spam' | 'trop_de_demandes' }

const SUCCES: Resultat = { etat: 'succes' }

/* Le cœur d'une demande, dans cet ordre : piège à robots, validation,
   disponibilité du rappel, Turnstile, limite par adresse IP, doublon,
   enregistrement, e-mails. Une demande enregistrée est un succès pour le
   client, même si un e-mail ne part pas : l'erreur est journalisée. */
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

  const messages: Message[] = [
    emailNouvelleDemande(demande, deps.emailSalvatore, demande.type === 'devis' ? deps.liensPhotos(demande.photos) : []),
  ]
  const confirmation = emailConfirmationClient(demande)
  if (confirmation) messages.push(confirmation)
  for (const m of messages) {
    try {
      await deps.expediteur.envoyer(m)
    } catch (e) {
      console.error(`E-mail non envoyé (${m.sujet}) pour la demande ${demande.id}`, e)
    }
  }
  return SUCCES
}

export function traiterDemandeRappel(
  entree: Record<string, unknown>,
  ip: string | null,
  deps: Dependances,
): Promise<Resultat> {
  return traiter(entree, ip, deps, () => {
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
  })
}

export function traiterDemandeDevis(
  entree: Record<string, unknown>,
  ip: string | null,
  deps: Dependances,
): Promise<Resultat> {
  return traiter(entree, ip, deps, () => {
    const v = validerDevis(entree)
    if (!v.ok) return v
    return {
      ok: true,
      demande: { ...v.donnees, type: 'devis', statut: 'nouvelle', recueLe: deps.maintenant().toISOString() },
    }
  })
}
