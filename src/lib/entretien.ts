import type { DepotDemandes } from '@/lib/demandes/depot'
import type { Expediteur } from '@/lib/emails/envoi'
import { emailSurveillance as messageSurveillance } from '@/lib/emails/modeles'
import type { StockageJson } from '@/lib/stockage'
import { partiesBruxelles } from '@/lib/temps'

export type DependancesEntretien = {
  depot: DepotDemandes
  limites: StockageJson
  expediteur: Expediteur
  supprimerPhotos(idDemande: string): Promise<void>
  maintenant: Date
  emailSurveillance: string
}

const HEURE = 60 * 60 * 1000

/** La tranche horaire du limiteur (AAAAMMJJHH, heure de Bruxelles). */
function tranche(instant: Date): string {
  const p = partiesBruxelles(instant)
  return `${p.date.replaceAll('-', '')}${String(p.heure).padStart(2, '0')}`
}

/* Lancé le 1er de chaque mois : efface les demandes reçues il y a plus de
   12 mois (et les photos des devis), vide les compteurs anti-abus périmés,
   puis envoie le point du mois écoulé. Cet e-mail part même sans demande :
   il garde le compte Brevo actif et prouve que le site tourne. */
export async function entretienMensuel(
  deps: DependancesEntretien,
): Promise<{ effacees: number; demandesDuMois: number }> {
  const aujourdhui = partiesBruxelles(deps.maintenant).date
  const [annee, mois] = aujourdhui.split('-').map(Number)
  const limite = `${annee - 1}${aujourdhui.slice(4)}`
  const moisPrecedent = mois === 1 ? `${annee - 1}-12` : `${annee}-${String(mois - 1).padStart(2, '0')}`

  let effacees = 0
  let rappels = 0
  let devis = 0
  for (const demande of await deps.depot.lister()) {
    const recue = partiesBruxelles(new Date(demande.recueLe)).date
    if (recue < limite) {
      try {
        if (demande.type === 'devis') await deps.supprimerPhotos(demande.id)
        await deps.depot.supprimer(demande.id)
        effacees += 1
      } catch (e) {
        console.error(`Demande ${demande.id} non effacée, nouvel essai le mois prochain.`, e)
      }
    } else if (recue.startsWith(moisPrecedent)) {
      if (demande.type === 'rappel') rappels += 1
      else devis += 1
    }
  }

  const seuil = tranche(new Date(deps.maintenant.getTime() - 2 * HEURE))
  for (const cle of await deps.limites.lister('limites/')) {
    if (cle.split('/')[1] < seuil) await deps.limites.supprimer(cle)
  }

  const demandesDuMois = rappels + devis
  if (deps.emailSurveillance) {
    await deps.expediteur.envoyer(
      messageSurveillance(deps.emailSurveillance, {
        mois: moisPrecedent,
        demandes: demandesDuMois,
        rappels,
        devis,
        effacees,
      }),
    )
  } else {
    console.warn("EMAIL_SURVEILLANCE n'est pas configuré : pas de point mensuel envoyé.")
  }
  return { effacees, demandesDuMois }
}
