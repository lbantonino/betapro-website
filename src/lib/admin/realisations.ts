import { estMetier, type MetierId } from '@/content/metiers'
import { cloudinary, configurer } from '../photos/cloudinary'
import { dansListe, trierPhotos, type ListeOrdre } from '../photos/selection'
import type { Photo } from '../photos/types'
import { conservationDepassee } from './conservation'
import type { Espace } from './espace'
import { nomDepuisPublicId } from './noms'
import { decisionNl } from './retraduction'
import { traduireVersNl, type DependancesTraduction } from './traduction'

export type SaisieRealisation = {
  publicId: string
  metier: MetierId
  titreFr: string
  legendeFr: string
  titreNl?: string
  legendeNl?: string
  surRealisations: boolean
  surService: boolean
}

export type ModificationRealisation = {
  metier: MetierId
  titreFr: string
  legendeFr: string
  titreNl: string
  legendeNl: string
  surRealisations: boolean
  surService: boolean
}

/* Les écritures dans Cloudinary, derrière une interface : les tests en
   fournissent une en mémoire. Le contexte est toujours passé au SDK en
   objet : à la main, un « | » ou un « = » dans un titre casserait tout. */
export interface EcrivainRealisations {
  ecrireContexte(publicId: string, contexte: Record<string, string>): Promise<void>
  etiqueter(publicId: string, etiquette: string): Promise<void>
  supprimer(publicId: string): Promise<void>
  /** Efface jusqu'à 100 photos en un appel ; rend celles qui ne sont plus dans Cloudinary. */
  supprimerLot(publicIds: string[]): Promise<string[]>
}

export function ecrivainCloudinary(): EcrivainRealisations {
  if (!configurer()) throw new Error("Cloudinary n'est pas configuré : impossible de modifier les réalisations.")
  return {
    async ecrireContexte(publicId, contexte) {
      /* Le SDK encode l'objet lui-même (il protège « | » et « = »), mais ses
         types n'annoncent qu'une chaîne. */
      await cloudinary.uploader.add_context(contexte as unknown as string, [publicId])
    },
    async etiqueter(publicId, etiquette) {
      await cloudinary.uploader.add_tag(etiquette, [publicId])
    },
    async supprimer(publicId) {
      await cloudinary.uploader.destroy(publicId, { invalidate: true })
    },
    async supprimerLot(publicIds) {
      if (publicIds.length === 0) return []
      /* Cloudinary répond photo par photo : « deleted », ou « not_found »
         pour une photo déjà partie, comptée comme la suppression unitaire. */
      const r: { deleted?: Record<string, string> } = await cloudinary.api.delete_resources(publicIds, { invalidate: true })
      return publicIds.filter((id) => r.deleted?.[id] === 'deleted' || r.deleted?.[id] === 'not_found')
    },
  }
}

export type DependancesRealisations = {
  lister(): Promise<Photo[]>
  ecrivain: EcrivainRealisations
  espace: Espace
  traduction: DependancesTraduction
  maintenant: () => Date
}

/* Après une publication, ce qu'il est advenu du néerlandais : traduit par
   DeepL, à vérifier (pas de clé, ou panne : il reprend le français), ou tout
   écrit à la main. L'écran ne dit « traduit tout seul » que dans le premier cas. */
export type NlPublication = 'traduit' | 'a_verifier' | 'saisi'

export type ResultatAdmin =
  | { etat: 'ok'; /** Publication seulement. */ nl?: NlPublication }
  | {
      etat: 'refuse'
      raison:
        | 'texte_manquant'
        | 'nl_manquant'
        | 'texte_trop_long'
        | 'hors_dossier'
        | 'introuvable'
        | 'trop_petite'
        | 'position_invalide'
        | 'destination_manquante'
      index?: number
    }

type Refus = Extract<ResultatAdmin, { etat: 'refuse' }>
type Raison = Refus['raison']

const TITRE_MAX = 80
const LEGENDE_MAX = 300

const refus = (raison: Raison, index?: number): Refus => (index === undefined ? { etat: 'refuse', raison } : { etat: 'refuse', raison, index })

/* Les photos qui comptent pour l'ordre : celles de la corbeille sont ignorées. */
const actives = (photos: Photo[]) => photos.filter((x) => !x.corbeilleLe)

function trouver(photos: Photo[], nom: string, d: DependancesRealisations, dansCorbeille = false): Photo | null {
  const publicId = `${d.espace.dossierRealisations}/${nom}`
  return photos.find((x) => x.publicId === publicId && !!x.corbeilleLe === dansCorbeille) ?? null
}

/* Titre 1 à 80, légende 0 à 300 (après trim), mêmes bornes pour le néerlandais saisi. */
function verifierTextes(t: { titreFr: string; legendeFr: string; titreNl?: string; legendeNl?: string }): Raison | null {
  if (!t.titreFr.trim()) return 'texte_manquant'
  const trop =
    t.titreFr.trim().length > TITRE_MAX ||
    (t.titreNl ?? '').trim().length > TITRE_MAX ||
    t.legendeFr.trim().length > LEGENDE_MAX ||
    (t.legendeNl ?? '').trim().length > LEGENDE_MAX
  return trop ? 'texte_trop_long' : null
}

function dansLeDossier(publicId: string, espace: Espace): boolean {
  const debut = `${espace.dossierRealisations}/`
  if (!publicId.startsWith(debut)) return false
  const nom = publicId.slice(debut.length)
  return nom !== '' && !nom.includes('/')
}

export async function publierRealisations(saisies: SaisieRealisation[], d: DependancesRealisations): Promise<ResultatAdmin> {
  // Tout est vérifié avant la moindre traduction ou écriture.
  for (const [i, s] of saisies.entries()) {
    if (!dansLeDossier(s.publicId, d.espace)) return refus('hors_dossier', i)
    if (!estMetier(s.metier)) return refus('texte_manquant', i)
    const raison = verifierTextes(s)
    if (raison) return refus(raison, i)
    if (!s.surRealisations && !s.surService) return refus('destination_manquante', i)
  }

  const t = saisies.map((s) => ({
    titreFr: s.titreFr.trim(),
    legendeFr: s.legendeFr.trim(),
    titreNl: (s.titreNl ?? '').trim(),
    legendeNl: (s.legendeNl ?? '').trim(),
  }))

  // Un seul appel de traduction pour tous les champs néerlandais manquants.
  const manquants: { saisie: number; champ: 'titreNl' | 'legendeNl'; fr: string }[] = []
  t.forEach((x, i) => {
    if (!x.titreNl) manquants.push({ saisie: i, champ: 'titreNl', fr: x.titreFr })
    if (!x.legendeNl && x.legendeFr) manquants.push({ saisie: i, champ: 'legendeNl', fr: x.legendeFr })
  })
  const aVerifier = new Set<number>()
  let nl: NlPublication = 'saisi'
  if (manquants.length > 0) {
    const r = await traduireVersNl(
      manquants.map((m) => m.fr),
      d.traduction,
    )
    if (r.etat === 'epuise') return refus('nl_manquant', manquants[0].saisie)
    manquants.forEach((m, k) => {
      t[m.saisie][m.champ] = r.textes[k]
      if (r.aVerifier) aVerifier.add(m.saisie)
    })
    nl = r.aVerifier ? 'a_verifier' : 'traduit'
  }

  // Les nouvelles photos passent devant toutes les autres : ordres m - n, …, m - 1.
  const existantes = actives(await d.lister())
  const plusPetit = existantes.length > 0 ? Math.min(...existantes.map((x) => x.ordre)) : 0
  for (const [i, s] of saisies.entries()) {
    // Le contexte d'abord, l'étiquette ensuite : la photo n'est visible qu'une fois complète.
    await d.ecrivain.ecrireContexte(s.publicId, {
      titre_fr: t[i].titreFr,
      titre_nl: t[i].titreNl,
      legende_fr: t[i].legendeFr,
      legende_nl: t[i].legendeNl,
      metier: s.metier,
      sur_realisations: s.surRealisations ? '1' : '0',
      sur_service: s.surService ? '1' : '0',
      publiee: '1',
      ordre: String(plusPetit - saisies.length + i),
      corbeille: '',
      nl_a_verifier: aVerifier.has(i) ? '1' : '',
    })
    await d.ecrivain.etiqueter(s.publicId, d.espace.etiquetteRealisation)
  }
  return { etat: 'ok', nl }
}

export async function modifierRealisation(nom: string, m: ModificationRealisation, d: DependancesRealisations): Promise<ResultatAdmin> {
  const raison = verifierTextes(m)
  if (raison || !estMetier(m.metier)) return refus(raison ?? 'texte_manquant')
  if (!m.surRealisations && !m.surService) return refus('destination_manquante')
  const photo = trouver(await d.lister(), nom, d)
  if (!photo) return refus('introuvable')

  const titreFr = m.titreFr.trim()
  const legendeFr = m.legendeFr.trim()
  const champs = [
    { fr: titreFr, nl: m.titreNl.trim(), avant: photo.titre },
    { fr: legendeFr, nl: m.legendeNl.trim(), avant: photo.legende },
  ].map((c) => ({
    ...c,
    decision: decisionNl({ frAvant: c.avant.fr, frApres: c.fr, nlAvant: c.avant.nl, nlSaisi: c.nl }),
  }))

  // Un français devenu vide donne un néerlandais vide ; sinon on retraduit en un seul appel.
  let flag = photo.nlAVerifier ? '1' : ''
  if (champs.some((c) => c.decision === 'garder' && c.nl !== c.avant.nl)) flag = ''
  for (const c of champs) if (!c.fr) c.nl = ''
  // Un néerlandais vidé alors que le français existe se retraduit aussi : jamais écrit vide
  // (une photo sans titre néerlandais disparaîtrait de l'admin).
  const envoyes = champs.filter((c) => c.fr && (c.decision === 'retraduire' || !c.nl))
  if (envoyes.length > 0) {
    const r = await traduireVersNl(
      envoyes.map((c) => c.fr),
      d.traduction,
    )
    if (r.etat === 'epuise') {
      // Un champ vide ne peut pas rester vide : on refuse. Un néerlandais périmé est gardé, à vérifier.
      if (envoyes.some((c) => !c.nl)) return refus('nl_manquant')
      flag = '1'
    } else {
      envoyes.forEach((c, k) => {
        c.nl = r.textes[k]
      })
      if (r.aVerifier) flag = '1'
    }
  }

  await d.ecrivain.ecrireContexte(photo.publicId, {
    titre_fr: titreFr,
    titre_nl: champs[0].nl,
    legende_fr: legendeFr,
    legende_nl: champs[1].nl,
    metier: m.metier,
    sur_realisations: m.surRealisations ? '1' : '0',
    sur_service: m.surService ? '1' : '0',
    nl_a_verifier: flag,
  })
  return { etat: 'ok' }
}

export async function changerPublication(nom: string, publiee: boolean, d: DependancesRealisations): Promise<ResultatAdmin> {
  const photo = trouver(await d.lister(), nom, d)
  if (!photo) return refus('introuvable')
  await d.ecrivain.ecrireContexte(photo.publicId, { publiee: publiee ? '1' : '0' })
  return { etat: 'ok' }
}

/* « Déplacer » échange la photo avec sa voisine dans la liste affichée (galerie
   ou page d'un service) en permutant leurs places dans la liste complète, puis
   renumérote de 1 à n. L'ordre reste commun à toutes les listes. On n'écrit que
   les photos dont l'ordre change. */
export async function deplacerRealisation(nom: string, sens: -1 | 1, vue: ListeOrdre, d: DependancesRealisations): Promise<ResultatAdmin> {
  const liste = trierPhotos(actives(await d.lister()))
  const photo = trouver(liste, nom, d)
  if (!photo) return refus('introuvable')
  const affichee = liste.filter((x) => dansListe(x, vue))
  const rang = affichee.indexOf(photo)
  if (rang === -1) return refus('introuvable')
  const voisine = affichee[rang + sens]
  if (!voisine) return { etat: 'ok' }

  const apres = [...liste]
  const a = apres.indexOf(photo)
  const b = apres.indexOf(voisine)
  ;[apres[a], apres[b]] = [apres[b], apres[a]]
  for (const [i, x] of apres.entries()) {
    if (x.ordre !== i + 1) await d.ecrivain.ecrireContexte(x.publicId, { ordre: String(i + 1) })
  }
  return { etat: 'ok' }
}

export async function mettreALaCorbeille(nom: string, d: DependancesRealisations): Promise<ResultatAdmin> {
  const photo = trouver(await d.lister(), nom, d)
  if (!photo) return refus('introuvable')
  await d.ecrivain.ecrireContexte(photo.publicId, { corbeille: d.maintenant().toISOString() })
  return { etat: 'ok' }
}

export async function restaurerRealisation(nom: string, d: DependancesRealisations): Promise<ResultatAdmin> {
  const photo = trouver(await d.lister(), nom, d, true)
  if (!photo) return refus('introuvable')
  // Passé 30 jours, l'entretien mensuel efface la photo : plus de restauration possible.
  if (photo.corbeilleLe && conservationDepassee(photo.corbeilleLe, d.maintenant())) return refus('introuvable')
  await d.ecrivain.ecrireContexte(photo.publicId, { corbeille: '' })
  return { etat: 'ok' }
}

// Réexporté : le module vit à part pour rester utilisable dans le navigateur.
export { nomDepuisPublicId }
