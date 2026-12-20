import { IMAGES } from '@/content/images'
import type { DepotDemandes } from '@/lib/demandes/depot'
import type { Expediteur } from '@/lib/emails/envoi'
import { emailSurveillance as messageSurveillance } from '@/lib/emails/modeles'
import type { Photo } from '@/lib/photos/types'
import { fusionnerImages, lireChoix, type ChoixPhoto } from '@/lib/photosSite/choix'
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
  /** Le ménage de l'admin : corbeille, photos fixes remplacées, sessions et jetons. */
  admin: {
    nettoyerAcces(): Promise<number>
    realisations(): Promise<Photo[]>
    /** Le magasin de l'admin, où vivent les choix « photos-site/<cle> ». */
    stockage: StockageJson
    supprimerPhoto(publicId: string): Promise<void>
  }
}

const HEURE = 60 * 60 * 1000
/* Les photos d'un devis jamais envoyé (visiteur parti, demande refusée)
   sont effacées après ce délai : assez pour qu'un envoi en cours aboutisse. */
const DELAI_PHOTOS_ORPHELINES = 30 * 24 * HEURE
/* La corbeille et les photos fixes remplacées se gardent 30 jours : le temps de restaurer ou de revenir en arrière. */
const DELAI_ADMIN = 30 * 24 * HEURE

/** La tranche horaire du limiteur (AAAAMMJJHH, heure de Bruxelles). */
function tranche(instant: Date): string {
  const p = partiesBruxelles(instant)
  return `${p.date.replaceAll('-', '')}${String(p.heure).padStart(2, '0')}`
}

const ancienne = (date: string, deps: DependancesEntretien) =>
  deps.maintenant.getTime() - new Date(date).getTime() >= DELAI_ADMIN

/* Le ménage de l'admin ; rend le nombre de photos réellement effacées de
   Cloudinary. Chaque effacement a son propre essai : une erreur est notée et
   laisse la photo pour le mois suivant, sans rien arrêter d'autre. */
async function menageAdmin(deps: DependancesEntretien): Promise<number> {
  const { admin } = deps
  let photosEffacees = 0
  const deja = new Set<string>()
  let protegees = new Set<string>(Object.values(IMAGES).map((i) => i.publicId))

  /* Une photo citée dans IMAGES ou affichée aujourd'hui, quelle que soit la
     clé, ne s'efface jamais : on le revérifie à chaque effacement. */
  const effacer = async (publicId: string, quoi: string): Promise<boolean> => {
    if (protegees.has(publicId)) return true
    if (deja.has(publicId)) return true
    try {
      await admin.supprimerPhoto(publicId)
      deja.add(publicId)
      photosEffacees += 1
      return true
    } catch (e) {
      console.error(`${quoi} ${publicId} non effacée, nouvel essai le mois prochain.`, e)
      return false
    }
  }

  // Les photos fixes d'abord : on a besoin de savoir lesquelles sont affichées.
  let choix: Partial<Record<string, ChoixPhoto>> = {}
  try {
    choix = await lireChoix(admin.stockage)
    protegees = new Set([...protegees, ...Object.values(fusionnerImages(choix)).map((i) => i.publicId)])
  } catch (e) {
    console.error('Photos du site non lues, nouvel essai le mois prochain.', e)
  }

  try {
    for (const photo of await admin.realisations()) {
      if (!photo.corbeilleLe || !ancienne(photo.corbeilleLe, deps)) continue
      await effacer(photo.publicId, 'Réalisation')
    }
  } catch (e) {
    console.error('Réalisations non listées, nouvel essai le mois prochain.', e)
  }

  for (const [cle, c] of Object.entries(choix)) {
    if (!c) continue
    try {
      let change = false
      let avant = c.avant
      if (avant && ancienne(avant.remplaceeLe, deps) && (await effacer(avant.publicId, 'Photo d’avant'))) {
        avant = null
        change = true
      }
      const aEffacer: ChoixPhoto['aEffacer'] = []
      for (const entree of c.aEffacer) {
        if (ancienne(entree.depuis, deps) && (await effacer(entree.publicId, 'Photo remplacée'))) change = true
        else aEffacer.push(entree)
      }
      if (change) await admin.stockage.ecrire(`photos-site/${cle}`, { ...c, avant, aEffacer })
    } catch (e) {
      console.error(`Photos de « ${cle} » non nettoyées, nouvel essai le mois prochain.`, e)
    }
  }

  try {
    await admin.nettoyerAcces()
  } catch (e) {
    console.error('Sessions et jetons expirés non effacés, nouvel essai le mois prochain.', e)
  }
  return photosEffacees
}

/* Lancé le 1er de chaque mois : efface les demandes reçues il y a plus de
   12 mois (et les photos des devis), les photos de devis jamais envoyés,
   vide les compteurs anti-abus périmés, fait le ménage de l'admin
   (corbeille, photos remplacées, sessions expirées), puis envoie le point du mois
   écoulé. Cet e-mail part même sans demande : il garde le compte Brevo
   actif et prouve que le site tourne. */
export async function entretienMensuel(deps: DependancesEntretien): Promise<{
  effacees: number
  demandesDuMois: number
  photosOrphelines: number
  emailsEnAttente: number
  photosEffacees: number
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

  const photosEffacees = await menageAdmin(deps)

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
        photosEffacees,
      }),
    )
  } else {
    console.warn("EMAIL_SURVEILLANCE n'est pas configuré : pas de point mensuel envoyé.")
  }
  return { effacees, demandesDuMois, photosOrphelines, emailsEnAttente, photosEffacees }
}
