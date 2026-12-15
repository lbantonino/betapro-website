/* Fonction planifiée de Netlify, lancée toutes les heures : renvoie à
   Salvatore l'e-mail des demandes dont l'envoi a échoué (voir
   src/lib/demandes/relance.ts). Sans demande en attente, elle ne fait
   qu'une lecture du stockage. */
import { depotDemandes } from '../../src/lib/demandes/depot'
import { relancerEmails } from '../../src/lib/demandes/relance'
import { expediteurParDefaut } from '../../src/lib/emails/envoi'
import { urlPhotoDevis } from '../../src/lib/photos/devis'
import { stockageParDefaut } from '../../src/lib/stockage'

export default async function relance(): Promise<void> {
  const { relancees, enEchec } = await relancerEmails({
    depot: depotDemandes(stockageParDefaut('demandes')),
    expediteur: expediteurParDefaut(),
    emailSalvatore: process.env.EMAIL_SALVATORE ?? '',
    liensPhotos: (ids) => ids.map(urlPhotoDevis),
  })
  if (relancees || enEchec) console.log(`Relance des e-mails : ${relancees} envoyé(s), ${enEchec} encore en échec.`)
}

export const config = { schedule: '@hourly' }
