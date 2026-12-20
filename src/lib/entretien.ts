import { IMAGES } from '@/content/images'
import type { DepotDemandes } from '@/lib/demandes/depot'
import type { Expediteur } from '@/lib/emails/envoi'
import { emailSurveillance as messageSurveillance } from '@/lib/emails/modeles'
import type { Photo } from '@/lib/photos/types'
import { conservationDepassee } from '@/lib/admin/conservation'
import { fusionnerImages, lireChoix, lireChoixDe } from '@/lib/photosSite/choix'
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

/** La tranche horaire du limiteur (AAAAMMJJHH, heure de Bruxelles). */
function tranche(instant: Date): string {
  const p = partiesBruxelles(instant)
  return `${p.date.replaceAll('-', '')}${String(p.heure).padStart(2, '0')}`
}

/* Le ménage de l'admin ; rend le nombre de photos réellement effacées de
   Cloudinary. Chaque effacement a son propre essai : une erreur est notée et
   laisse la photo pour le mois suivant, sans rien arrêter d'autre.
   Les choix du client peuvent changer pendant le ménage (un « Revenir », un
   remplacement) : on les relit avant chaque effacement et avant chaque
   écriture, jamais une copie prise au départ. */
async function menageAdmin(deps: DependancesEntretien): Promise<number> {
  const { admin } = deps
  let photosEffacees = 0
  const deja = new Set<string>()
  const ancienne = (date: string) => conservationDepassee(date, deps.maintenant)

  /* Une photo citée dans IMAGES (les photos par défaut) ou affichée
     aujourd'hui, quelle que soit la clé, ne s'efface jamais. */
  const protegees = async (): Promise<Set<string>> => {
    const ids = new Set(Object.values(IMAGES).map((i) => i.publicId))
    for (const i of Object.values(fusionnerImages(await lireChoix(admin.stockage)))) ids.add(i.publicId)
    return ids
  }

  /* « retiree » : effacée ou protégée, on peut l'ôter de la liste ; « echec » : à garder. */
  const effacer = async (publicId: string, quoi: string): Promise<'retiree' | 'echec'> => {
    try {
      if ((await protegees()).has(publicId) || deja.has(publicId)) return 'retiree'
      await admin.supprimerPhoto(publicId)
      deja.add(publicId)
      photosEffacees += 1
      return 'retiree'
    } catch (e) {
      console.error(`${quoi} ${publicId} non effacée, nouvel essai le mois prochain.`, e)
      return 'echec'
    }
  }

  // Les photos fixes d'abord, une clé après l'autre.
  let cles: string[] = []
  try {
    cles = Object.keys(await lireChoix(admin.stockage))
  } catch (e) {
    console.error('Photos du site non lues, nouvel essai le mois prochain.', e)
  }
  for (const cle of cles) {
    try {
      const vu = await lireChoixDe(admin.stockage, cle)
      if (!vu) continue
      let avantRetire = false
      const retirees: { publicId: string; depuis: string }[] = []
      if (vu.avant && ancienne(vu.avant.remplaceeLe)) {
        avantRetire = (await effacer(vu.avant.publicId, 'Photo d’avant')) === 'retiree'
      }
      for (const entree of vu.aEffacer) {
        if (ancienne(entree.depuis) && (await effacer(entree.publicId, 'Photo remplacée')) === 'retiree') retirees.push(entree)
      }
      if (!avantRetire && retirees.length === 0) continue

      /* On repart du choix tel qu'il est maintenant, et on n'ôte que ce
         qu'on vient de traiter : un « avant » changé entre-temps est laissé. */
      const frais = await lireChoixDe(admin.stockage, cle)
      if (!frais) continue
      const avantIdentique =
        avantRetire && frais.avant?.publicId === vu.avant?.publicId && frais.avant?.remplaceeLe === vu.avant?.remplaceeLe
      const aEffacer = frais.aEffacer.filter((e) => !retirees.some((r) => r.publicId === e.publicId && r.depuis === e.depuis))
      const avant = avantIdentique ? null : frais.avant
      if (avant !== frais.avant || aEffacer.length !== frais.aEffacer.length) {
        await admin.stockage.ecrire(`photos-site/${cle}`, { ...frais, avant, aEffacer })
      }
    } catch (e) {
      console.error(`Photos de « ${cle} » non nettoyées, nouvel essai le mois prochain.`, e)
    }
  }

  try {
    for (const photo of await admin.realisations()) {
      if (!photo.corbeilleLe || !ancienne(photo.corbeilleLe)) continue
      await effacer(photo.publicId, 'Réalisation')
    }
  } catch (e) {
    console.error('Réalisations non listées, nouvel essai le mois prochain.', e)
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
