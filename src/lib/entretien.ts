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
  /** Les dossiers de photos de devis, avec la date de leur photo la plus récente. */
  listerPhotosDevis(): Promise<{ idDemande: string; creeLe: Date }[]>
  maintenant: Date
  emailSurveillance: string
}

const HEURE = 60 * 60 * 1000
/* Les photos d'un devis jamais envoyé (visiteur parti, demande refusée)
   sont effacées après ce délai : assez pour qu'un envoi en cours aboutisse. */
const DELAI_PHOTOS_ORPHELINES = 30 * 24 * HEURE

/** La tranche horaire du limiteur (AAAAMMJJHH, heure de Bruxelles). */
function tranche(instant: Date): string {
  const p = partiesBruxelles(instant)
  return `${p.date.replaceAll('-', '')}${String(p.heure).padStart(2, '0')}`
}

/* Lancé le 1er de chaque mois : efface les demandes reçues il y a plus de
   12 mois (et les photos des devis), les photos de devis jamais envoyés,
   vide les compteurs anti-abus périmés, puis envoie le point du mois
   écoulé. Cet e-mail part même sans demande : il garde le compte Brevo
   actif et prouve que le site tourne. */
export async function entretienMensuel(deps: DependancesEntretien): Promise<{
  effacees: number
  demandesDuMois: number
  photosOrphelines: number
  emailsEnAttente: number
}> {
  const aujourdhui = partiesBruxelles(deps.maintenant).date
  const [annee, mois] = aujourdhui.split('-').map(Number)
  const limite = `${annee - 1}${aujourdhui.slice(4)}`
  const moisPrecedent = mois === 1 ? `${annee - 1}-12` : `${annee}-${String(mois - 1).padStart(2, '0')}`

  let effacees = 0
  let rappels = 0
  let devis = 0
  let emailsEnAttente = 0
  const demandes = await deps.depot.lister()
  for (const demande of demandes) {
    const recue = partiesBruxelles(new Date(demande.recueLe)).date
    if (recue < limite) {
      try {
        if (demande.type === 'devis') await deps.supprimerPhotos(demande.id)
        await deps.depot.supprimer(demande.id)
        effacees += 1
      } catch (e) {
        console.error(`Demande ${demande.id} non effacée, nouvel essai le mois prochain.`, e)
      }
      continue
    }
    if (demande.emailEnAttente) emailsEnAttente += 1
    if (recue.startsWith(moisPrecedent)) {
      if (demande.type === 'rappel') rappels += 1
      else devis += 1
    }
  }

  let photosOrphelines = 0
  const connues = new Set(demandes.map((d) => d.id))
  const avant = deps.maintenant.getTime() - DELAI_PHOTOS_ORPHELINES
  try {
    for (const dossier of await deps.listerPhotosDevis()) {
      if (connues.has(dossier.idDemande) || dossier.creeLe.getTime() >= avant) continue
      try {
        await deps.supprimerPhotos(dossier.idDemande)
        photosOrphelines += 1
      } catch (e) {
        console.error(`Photos du devis ${dossier.idDemande} non effacées, nouvel essai le mois prochain.`, e)
      }
    }
  } catch (e) {
    console.error('Photos de devis non listées, nouvel essai le mois prochain.', e)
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
        photosOrphelines,
        emailsEnAttente,
      }),
    )
  } else {
    console.warn("EMAIL_SURVEILLANCE n'est pas configuré : pas de point mensuel envoyé.")
  }
  return { effacees, demandesDuMois, photosOrphelines, emailsEnAttente }
}
