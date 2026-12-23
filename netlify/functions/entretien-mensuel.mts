/* Fonction planifiée de Netlify, lancée le 1er de chaque mois à minuit
   (UTC) : efface les vieilles demandes, fait le ménage de l'admin
   (corbeille, anciennes photos, sessions expirées) et envoie le point mensuel.
   Les imports sont relatifs ; les modules du site utilisent les chemins
   « @/ » du tsconfig, qu'esbuild sait lire. Cette fonction est assemblée
   hors de Next : rien de ce qu'elle importe ne doit toucher à « next/... »
   (ni next/cache, ni next/headers). À vérifier au premier aperçu
   Netlify (journal de la fonction). */
import { espaceAdmin } from '../../src/lib/admin/espace'
import { nettoyerAcces } from '../../src/lib/admin/acces'
import { personnesAutorisees } from '../../src/lib/admin/personnes'
import { ecrivainCloudinary } from '../../src/lib/admin/realisations'
import { limiteur } from '../../src/lib/anti-spam/limiteur'
import { depotDemandes } from '../../src/lib/demandes/depot'
import { expediteurParDefaut } from '../../src/lib/emails/envoi'
import { entretienMensuel } from '../../src/lib/entretien'
import { listerPhotosDevis, supprimerPhotosDevis } from '../../src/lib/photos/devis'
import { chercherRealisations } from '../../src/lib/photos/chercher'
import { urlAdmin } from '../../src/lib/site'
import { stockageParDefaut } from '../../src/lib/stockage'

export default async function entretien(): Promise<void> {
  /* Netlify ne lance les fonctions planifiées que sur le site publié : on
     travaille donc toujours dans l'espace de production, sans dépendre de
     la variable ESPACE_ADMIN. */
  const espace = espaceAdmin({ ESPACE_ADMIN: 'production' })
  const limites = stockageParDefaut(espace.magasinLimites)
  const stockageAdmin = stockageParDefaut(espace.magasin)
  const expediteur = expediteurParDefaut()

  const resultat = await entretienMensuel({
    depot: depotDemandes(stockageParDefaut(espace.magasinDemandes)),
    limites,
    essais: [stockageParDefaut('demandes-essai'), stockageParDefaut('limites-essai')],
    expediteur,
    supprimerPhotos: supprimerPhotosDevis,
    listerPhotosDevis,
    maintenant: new Date(),
    emailSurveillance: process.env.EMAIL_SURVEILLANCE ?? '',
    admin: {
      stockage: stockageAdmin,
      realisations: () => chercherRealisations(espace),
      espace,
      supprimerPhoto: (publicId) => ecrivainCloudinary().supprimer(publicId),
      supprimerRealisations: (publicIds) => ecrivainCloudinary().supprimerLot(publicIds),
      /* Le nettoyage ne se sert que du magasin et de l'horloge : le reste
         est là pour le type, sans importer le côté serveur de Next. */
      nettoyerAcces: () =>
        nettoyerAcces({
          stockage: stockageAdmin,
          personnes: personnesAutorisees(),
          expediteur,
          limiteurIp: limiteur(limites, 'entretien:admin-ip'),
          limiteurEmail: limiteur(limites, 'entretien:admin-email'),
          verifierJeton: async () => false,
          maintenant: () => new Date(),
          attendre: async () => undefined,
          urlAdmin: urlAdmin(),
        }),
    },
  })
  console.log(
    `Entretien mensuel : ${resultat.effacees} demande(s) effacée(s), ${resultat.demandesDuMois} le mois dernier, ` +
      `${resultat.photosOrphelines} dossier(s) de photos abandonnés effacés, ${resultat.emailsEnAttente} e-mail(s) en attente, ` +
      `${resultat.photosEffacees} photo(s) de l'admin effacée(s).`,
  )
}

export const config = { schedule: '@monthly' }
