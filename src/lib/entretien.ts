import { IMAGES } from '@/content/images'
import type { Espace } from '@/lib/admin/espace'
import type { DepotDemandes } from '@/lib/demandes/depot'
import type { Expediteur } from '@/lib/emails/envoi'
import { emailSurveillance as messageSurveillance } from '@/lib/emails/modeles'
import type { Photo } from '@/lib/photos/types'
import { conservationDepassee } from '@/lib/admin/conservation'
import { fusionnerImages, lireChoix, lireChoixDe } from '@/lib/photosSite/choix'
import { publicIdsUtilises } from '@/lib/photosSite/emplacements'
import type { StockageJson } from '@/lib/stockage'
import { partiesBruxelles } from '@/lib/temps'

export type DependancesEntretien = {
  depot: DepotDemandes
  limites: StockageJson
  /** Les magasins des aperçus (demandes et compteurs) : vidés à chaque passage. */
  essais: StockageJson[]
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
    /** Les dossiers de l'espace : rien ne s'efface en dehors. */
    espace: Pick<Espace, 'dossierSite' | 'dossierRealisations'>
    supprimerPhoto(publicId: string): Promise<void>
    /** Efface un lot de réalisations (100 au plus) en un appel ; rend celles qui n'y sont plus. */
    supprimerRealisations(publicIds: string[]): Promise<string[]>
  }
  /** L'horloge du budget de temps, en millisecondes (Date.now par défaut). */
  horloge?: () => number
}

const HEURE = 60 * 60 * 1000
/* Les photos d'un devis jamais envoyé (visiteur parti, demande refusée)
   sont effacées après ce délai : assez pour qu'un envoi en cours aboutisse. */
const DELAI_PHOTOS_ORPHELINES = 30 * 24 * HEURE
/* Netlify coupe une fonction planifiée au bout de 30 secondes. Passé ce
   budget, le ménage s'arrête (le reste attend le mois suivant) pour laisser
   le temps d'envoyer le point mensuel, puis de vider les compteurs. */
const BUDGET = 20 * 1000
const BUDGET_COMPTEURS = 27 * 1000
/* L'API d'administration de Cloudinary efface 100 photos au plus par appel. */
const TAILLE_LOT = 100

type Budget = () => boolean

/** La tranche horaire du limiteur (AAAAMMJJHH, heure de Bruxelles). */
function tranche(instant: Date): string {
  const p = partiesBruxelles(instant)
  return `${p.date.replaceAll('-', '')}${String(p.heure).padStart(2, '0')}`
}

/* Une photo de l'admin est rangée directement dans son dossier, jamais plus bas. */
function dansLeDossier(publicId: string, dossier: string): boolean {
  const debut = `${dossier}/`
  if (!publicId.startsWith(debut)) return false
  const nom = publicId.slice(debut.length)
  return nom !== '' && !nom.includes('/')
}

/* Défense en profondeur : un identifiant hors du dossier attendu (donnée
   abîmée, erreur de code) n'est jamais effacé, et on le note. */
function horsDossier(quoi: string, publicId: string, dossier: string): boolean {
  if (dansLeDossier(publicId, dossier)) return false
  console.error(`${quoi} ${publicId} hors du dossier ${dossier} : rien n'est effacé.`)
  return true
}

/* Le ménage de l'admin ; rend le nombre de photos réellement effacées de
   Cloudinary. Chaque effacement a son propre essai : une erreur est notée et
   laisse la photo pour le mois suivant, sans rien arrêter d'autre.
   Les choix du client peuvent changer pendant le ménage (un « Revenir », un
   remplacement) : chaque clé est relue juste avant d'être traitée, avec les
   photos affichées à cet instant, et relue encore avant d'être écrite, jamais
   une copie prise au départ. */
async function menageAdmin(deps: DependancesEntretien, horsBudget: Budget): Promise<number> {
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
  const effacer = async (publicId: string, quoi: string, gardees: Set<string>): Promise<'retiree' | 'echec'> => {
    try {
      /* Règle d'effacement : un fichier du dossier des réalisations n'est jamais
         effacé ici (seule la corbeille des réalisations l'efface, et jamais tant
         qu'un emplacement l'utilise). On ôte seulement la référence du choix. */
      if (dansLeDossier(publicId, admin.espace.dossierRealisations)) return 'retiree'
      if (gardees.has(publicId) || deja.has(publicId)) return 'retiree'
      if (horsDossier(quoi, publicId, admin.espace.dossierSite) || horsBudget()) return 'echec'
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
    if (horsBudget()) return photosEffacees
    try {
      const vu = await lireChoixDe(admin.stockage, cle)
      if (!vu) continue
      const avantExpire = !!vu.avant && ancienne(vu.avant.remplaceeLe)
      const expirees = vu.aEffacer.filter((e) => ancienne(e.depuis))
      if (!avantExpire && expirees.length === 0) continue

      // Les photos affichées, lues une fois pour toute la clé.
      const gardees = await protegees()
      let avantRetire = false
      const retirees: { publicId: string; depuis: string }[] = []
      if (vu.avant && avantExpire) {
        avantRetire = (await effacer(vu.avant.publicId, 'Photo d’avant', gardees)) === 'retiree'
      }
      for (const entree of expirees) {
        if ((await effacer(entree.publicId, 'Photo remplacée', gardees)) === 'retiree') retirees.push(entree)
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

  /* Les réalisations vivent dans leur propre dossier : effacement par lots.
     Règle d'effacement : une réalisation qui sert encore de fond (photo actuelle
     d'un emplacement ou « photo d'avant ») n'est jamais effacée, même à la
     corbeille depuis plus de 30 jours ; elle attend le mois suivant. Si les
     choix ne se lisent pas, on ne peut pas savoir : rien n'est effacé ce mois-ci. */
  if (horsBudget()) return photosEffacees
  let aEffacer: string[] = []
  try {
    const candidates = (await admin.realisations())
      .filter((p) => p.corbeilleLe && ancienne(p.corbeilleLe))
      .map((p) => p.publicId)
      .filter((id) => !deja.has(id) && !horsDossier('Réalisation', id, admin.espace.dossierRealisations))
    if (candidates.length > 0) {
      let utilisees: Set<string> | null = null
      try {
        utilisees = publicIdsUtilises(await lireChoix(admin.stockage))
      } catch (e) {
        console.error('Choix des photos du site non lus : aucune réalisation effacée ce mois-ci.', e)
      }
      if (utilisees) aEffacer = candidates.filter((id) => !utilisees.has(id))
    }
  } catch (e) {
    console.error('Réalisations non listées, nouvel essai le mois prochain.', e)
  }
  for (let i = 0; i < aEffacer.length; i += TAILLE_LOT) {
    if (horsBudget()) return photosEffacees
    const lot = aEffacer.slice(i, i + TAILLE_LOT)
    try {
      const parties = new Set(await admin.supprimerRealisations(lot))
      photosEffacees += lot.filter((id) => parties.has(id)).length
      const restees = lot.filter((id) => !parties.has(id))
      if (restees.length > 0) console.error(`Réalisations non effacées, nouvel essai le mois prochain : ${restees.join(', ')}`)
    } catch (e) {
      console.error(`${lot.length} réalisation(s) non effacée(s), nouvel essai le mois prochain.`, e)
    }
  }

  if (horsBudget()) return photosEffacees
  try {
    await admin.nettoyerAcces()
  } catch (e) {
    console.error('Sessions et jetons expirés non effacés, nouvel essai le mois prochain.', e)
  }
  return photosEffacees
}

/* Les compteurs anti-abus périmés, et tout ce qu'ont laissé les aperçus.
   Après une attaque, ils peuvent être très nombreux : l'effacement va par
   paquets, et s'arrête avant que Netlify ne coupe la fonction. */
async function viderCompteurs(deps: DependancesEntretien, tempsEcoule: Budget): Promise<void> {
  const vider = async (magasin: StockageJson, cles: string[]) => {
    for (let i = 0; i < cles.length && !tempsEcoule(); i += 20) {
      await Promise.all(cles.slice(i, i + 20).map((cle) => magasin.supprimer(cle)))
    }
  }
  try {
    const seuil = tranche(new Date(deps.maintenant.getTime() - 2 * HEURE))
    await vider(deps.limites, (await deps.limites.lister('limites/')).filter((cle) => cle.split('/')[1] < seuil))
    for (const magasin of deps.essais) await vider(magasin, await magasin.lister(''))
  } catch (e) {
    console.error('Compteurs non vidés, nouvel essai le mois prochain.', e)
  }
}

/* Lancé le 1er de chaque mois : efface les demandes reçues il y a plus de
   12 mois (et les photos des devis), les photos de devis jamais envoyés,
   fait le ménage de l'admin (corbeille, photos remplacées, sessions
   expirées), envoie le point du mois écoulé, puis vide les compteurs
   anti-abus périmés. Cet e-mail part même sans demande, et même quand le
   budget de temps a coupé le ménage : il garde le compte Brevo actif et
   prouve que le site tourne. */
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

  const horloge = deps.horloge ?? Date.now
  const debut = horloge()
  let coupe = false
  const horsBudget: Budget = () => {
    if (!coupe && horloge() - debut > BUDGET) {
      coupe = true
      console.warn("Entretien : budget de temps atteint, le reste du ménage attend le mois prochain.")
    }
    return coupe
  }

  let effacees = 0
  let rappels = 0
  let devis = 0
  let emailsEnAttente = 0
  const demandes = await deps.depot.lister()
  for (const demande of demandes) {
    const recue = partiesBruxelles(new Date(demande.recueLe)).date
    if (recue < limite) {
      if (horsBudget()) continue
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
    for (const dossier of horsBudget() ? [] : await deps.listerPhotosDevis()) {
      if (connues.has(dossier.idDemande) || dossier.creeLe.getTime() >= avant) continue
      if (horsBudget()) break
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

  const photosEffacees = await menageAdmin(deps, horsBudget)

  const demandesDuMois = rappels + devis
  try {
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
  } finally {
    await viderCompteurs(deps, () => horloge() - debut > BUDGET_COMPTEURS)
  }
  return { effacees, demandesDuMois, photosOrphelines, emailsEnAttente, photosEffacees }
}
