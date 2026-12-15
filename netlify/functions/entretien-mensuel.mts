/* Fonction planifiée de Netlify, lancée le 1er de chaque mois à minuit
   (UTC) : efface les vieilles demandes et envoie le point mensuel.
   Les imports sont relatifs ; les modules du site utilisent les chemins
   « @/ » du tsconfig, qu'esbuild sait lire. À vérifier au premier aperçu
   Netlify (journal de la fonction). */
import { depotDemandes } from '../../src/lib/demandes/depot'
import { expediteurParDefaut } from '../../src/lib/emails/envoi'
import { entretienMensuel } from '../../src/lib/entretien'
import { listerPhotosDevis, supprimerPhotosDevis } from '../../src/lib/photos/devis'
import { stockageParDefaut } from '../../src/lib/stockage'

export default async function entretien(): Promise<void> {
  const resultat = await entretienMensuel({
    depot: depotDemandes(stockageParDefaut('demandes')),
    limites: stockageParDefaut('limites'),
    expediteur: expediteurParDefaut(),
    supprimerPhotos: supprimerPhotosDevis,
    listerPhotosDevis,
    maintenant: new Date(),
    emailSurveillance: process.env.EMAIL_SURVEILLANCE ?? '',
  })
  console.log(
    `Entretien mensuel : ${resultat.effacees} demande(s) effacée(s), ${resultat.demandesDuMois} le mois dernier, ` +
      `${resultat.photosOrphelines} dossier(s) de photos abandonnés effacés, ${resultat.emailsEnAttente} e-mail(s) en attente.`,
  )
}

export const config = { schedule: '@monthly' }
