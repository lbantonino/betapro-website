import { COORDONNEES_PAR_DEFAUT, type Coordonnees } from '@/content/entreprise'
import { decisionNl } from '../admin/retraduction'
import { traduireVersNl, type DependancesTraduction } from '../admin/traduction'
import type { StockageJson } from '../stockage'
import { telephoneBelge } from '../telephone'
import { CLE_COORDONNEES, type CoordonneesEnregistrees } from './magasin'

/* Ce que Salvatore saisit dans « Mes coordonnées ». Les numéros arrivent
   comme il les écrit (« 0470 12 34 56 ») : le serveur les normalise. */
export type SaisieCoordonnees = {
  telephone: string
  whatsappMemeNumero: boolean
  whatsapp: string
  email: string
  adresse: string
  codePostal: string
  commune: string
  horairesFr: string
  horairesNl: string
}

export type ResultatCoordonnees =
  | { etat: 'ok' }
  | {
      etat: 'refuse'
      raison:
        | 'telephone_invalide'
        | 'whatsapp_invalide'
        | 'email_invalide'
        | 'code_postal_invalide'
        | 'texte_manquant'
        | 'texte_trop_long'
        | 'nl_manquant'
    }

export type DependancesCoordonnees = {
  stockage: StockageJson
  traduction: DependancesTraduction
  maintenant: () => Date
}

const TEXTE_MAX = 120
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const CODE_POSTAL = /^[1-9]\d{3}$/

type Refus = Extract<ResultatCoordonnees, { etat: 'refuse' }>
const refus = (raison: Refus['raison']): Refus => ({ etat: 'refuse', raison })

export async function enregistrerCoordonnees(s: SaisieCoordonnees, d: DependancesCoordonnees): Promise<ResultatCoordonnees> {
  // Tout est vérifié avant la moindre traduction ou écriture.
  const telephoneE164 = telephoneBelge(s.telephone)
  if (!telephoneE164) return refus('telephone_invalide')
  let whatsappE164: string | null
  if (s.whatsappMemeNumero) whatsappE164 = telephoneE164
  else if (s.whatsapp.trim() === '') whatsappE164 = null
  else {
    whatsappE164 = telephoneBelge(s.whatsapp)
    if (!whatsappE164) return refus('whatsapp_invalide')
  }

  const email = s.email.trim()
  const adresse = s.adresse.trim()
  const codePostal = s.codePostal.trim()
  const commune = s.commune.trim()
  const horairesFr = s.horairesFr.trim()
  const horairesNlSaisi = s.horairesNl.trim()
  // Un e-mail vide est permis : l'élément disparaît du site.
  if (email !== '' && !EMAIL.test(email)) return refus('email_invalide')
  if (!CODE_POSTAL.test(codePostal)) return refus('code_postal_invalide')
  if (!commune || !horairesFr) return refus('texte_manquant')
  if ([email, adresse, commune, horairesFr, horairesNlSaisi].some((t) => t.length > TEXTE_MAX)) return refus('texte_trop_long')

  const ancien = await d.stockage.lire<CoordonneesEnregistrees>(CLE_COORDONNEES)
  const courantes: Coordonnees = ancien ?? COORDONNEES_PAR_DEFAUT
  const decision = decisionNl({
    frAvant: courantes.horaires.fr,
    frApres: horairesFr,
    nlAvant: courantes.horaires.nl,
    nlSaisi: horairesNlSaisi,
  })

  let horairesNl = horairesNlSaisi
  let aVerifier = ancien?.horairesNlAVerifier ?? false
  // Un néerlandais corrigé à la main n'a plus besoin d'être vérifié.
  if (decision === 'garder' && horairesNl !== courantes.horaires.nl) aVerifier = false

  // Néerlandais vide, ou français changé sans que le néerlandais l'ait été : on traduit.
  if (decision === 'retraduire' || !horairesNl) {
    const r = await traduireVersNl([horairesFr], d.traduction)
    if (r.etat === 'epuise') {
      // Un champ vide ne peut pas rester vide ; un néerlandais périmé est gardé, à vérifier.
      if (!horairesNl) return refus('nl_manquant')
      aVerifier = true
    } else {
      horairesNl = r.textes[0]
      aVerifier = r.aVerifier
    }
  }

  const enregistrees: CoordonneesEnregistrees = {
    telephoneE164,
    whatsappE164,
    email,
    adresse,
    codePostal,
    commune,
    horaires: { fr: horairesFr, nl: horairesNl },
    horairesNlAVerifier: aVerifier,
    modifieLe: d.maintenant().toISOString(),
  }
  await d.stockage.ecrire(CLE_COORDONNEES, enregistrees)
  return { etat: 'ok' }
}
