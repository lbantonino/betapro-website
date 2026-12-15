import { emailNouvelleDemande } from '@/lib/emails/modeles'
import type { Dependances } from './traiter'
import type { Demande } from './types'

export type DependancesRelance = Pick<Dependances, 'depot' | 'expediteur' | 'emailSalvatore' | 'liensPhotos'>

/* Lancée toutes les heures : renvoie à Salvatore l'e-mail des demandes
   marquées « en attente » (Brevo en panne, adresse manquante…). Tant
   qu'il n'y a pas d'admin, c'est le seul moyen qu'il les voie. */
export async function relancerEmails(deps: DependancesRelance): Promise<{ relancees: number; enEchec: number }> {
  let relancees = 0
  let enEchec = 0
  for (const demande of await deps.depot.lister()) {
    if (!demande.emailEnAttente) continue
    const sansMarque: Demande = { ...demande }
    delete sansMarque.emailEnAttente
    try {
      await deps.expediteur.envoyer(
        emailNouvelleDemande(
          sansMarque,
          deps.emailSalvatore,
          sansMarque.type === 'devis' ? deps.liensPhotos(sansMarque.photos) : [],
        ),
      )
      await deps.depot.enregistrer(sansMarque)
      relancees += 1
    } catch (e) {
      console.error(`Relance de l'e-mail de la demande ${demande.id} sans succès.`, e)
      enEchec += 1
    }
  }
  return { relancees, enEchec }
}
