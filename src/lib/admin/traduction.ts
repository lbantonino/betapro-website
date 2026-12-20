import type { Expediteur } from '../emails/envoi'
import type { StockageJson } from '../stockage'
import { emailAlerteQuota } from './emails'

type Fetcher = (url: string, init?: RequestInit) => Promise<Response>

export type Traducteur = {
  traduire(textes: string[]): Promise<{ etat: 'ok'; textes: string[] } | { etat: 'quota' } | { etat: 'panne' }>
  usage(): Promise<{ utilises: number; limite: number } | null>
}

/* Les clés du niveau gratuit finissent par « :fx » et ont leur propre adresse. */
export function traducteurDeepl(cle: string, fetcher: Fetcher = fetch): Traducteur {
  const base = cle.endsWith(':fx') ? 'https://api-free.deepl.com' : 'https://api.deepl.com'
  const entetes = { Authorization: `DeepL-Auth-Key ${cle}`, 'Content-Type': 'application/json' }
  return {
    async traduire(textes) {
      try {
        const reponse = await fetcher(`${base}/v2/translate`, {
          method: 'POST',
          headers: entetes,
          body: JSON.stringify({ text: textes, source_lang: 'FR', target_lang: 'NL' }),
          signal: AbortSignal.timeout(10_000),
        })
        if (reponse.status === 456) return { etat: 'quota' }
        /* Une clé fausse (403) ou un DeepL en panne (5xx) doit se voir dans le
           journal : le statut seul, jamais la clé ni les textes. */
        if (!reponse.ok) {
          console.error(`DeepL a refusé la traduction (statut HTTP ${reponse.status}).`)
          return { etat: 'panne' }
        }
        const corps = (await reponse.json()) as { translations?: { text: string }[] }
        const traduits = corps.translations?.map((t) => t.text)
        if (!traduits || traduits.length !== textes.length) {
          console.error('DeepL a rendu une réponse inattendue.')
          return { etat: 'panne' }
        }
        return { etat: 'ok', textes: traduits }
      } catch (e) {
        // Réseau coupé, délai dépassé : le nom de l'erreur seulement.
        console.error(`DeepL ne répond pas (${e instanceof Error ? e.name : 'erreur inconnue'}).`)
        return { etat: 'panne' }
      }
    },
    async usage() {
      try {
        const reponse = await fetcher(`${base}/v2/usage`, { headers: entetes, signal: AbortSignal.timeout(10_000) })
        if (!reponse.ok) return null
        const corps = (await reponse.json()) as { character_count: number; character_limit: number }
        return { utilises: corps.character_count, limite: corps.character_limit }
      } catch {
        return null
      }
    },
  }
}

export type DependancesTraduction = {
  traducteur: Traducteur | null
  stockage: StockageJson
  expediteur: Expediteur
  emailDeveloppeur: string
}

type Etat = { epuise: boolean; alerte90: boolean }
const CLE_ETAT = 'traduction/etat'

async function lireEtat(s: StockageJson): Promise<Etat> {
  return (await s.lire<Etat>(CLE_ETAT)) ?? { epuise: false, alerte90: false }
}

/* L'état « épuisé » est définitif : l'offre Developer de DeepL donne 1 000 000
   de caractères au total, sans remise à zéro. Après un passage à une offre payante,
   supprimer la clé « traduction/etat » du magasin de l'admin pour le lever. */
export async function traductionEpuisee(d: DependancesTraduction): Promise<boolean> {
  return (await lireEtat(d.stockage)).epuise
}

/* Après une traduction réussie : alerte à 90 %, épuisement à 100 %.
   Une erreur ici ne doit jamais faire perdre la traduction. */
async function suivreUsage(d: DependancesTraduction, traducteur: Traducteur): Promise<void> {
  try {
    const usage = await traducteur.usage()
    if (!usage || usage.limite <= 0) return
    const etat = await lireEtat(d.stockage)
    const suivant = { ...etat }
    if (usage.utilises >= usage.limite) suivant.epuise = true
    if (usage.utilises / usage.limite >= 0.9 && !etat.alerte90) {
      try {
        await d.expediteur.envoyer(emailAlerteQuota(d.emailDeveloppeur, usage))
        suivant.alerte90 = true
      } catch (e) {
        console.error('Alerte de quota DeepL non envoyée :', e instanceof Error ? e.message : e)
      }
    }
    if (suivant.epuise !== etat.epuise || suivant.alerte90 !== etat.alerte90) {
      await d.stockage.ecrire(CLE_ETAT, suivant)
    }
  } catch (e) {
    console.error('Suivi du quota DeepL impossible :', e instanceof Error ? e.message : e)
  }
}

export async function traduireVersNl(
  textes: string[],
  d: DependancesTraduction,
): Promise<{ etat: 'traduit'; textes: string[]; aVerifier: boolean } | { etat: 'epuise' }> {
  const etat = await lireEtat(d.stockage)
  if (etat.epuise) return { etat: 'epuise' }

  const aEnvoyer = textes.filter((t) => t !== '')
  if (aEnvoyer.length === 0) return { etat: 'traduit', textes: [...textes], aVerifier: false }
  if (!d.traducteur) return { etat: 'traduit', textes: [...textes], aVerifier: true }

  const resultat = await d.traducteur.traduire(aEnvoyer)
  if (resultat.etat === 'quota') {
    await d.stockage.ecrire(CLE_ETAT, { ...etat, epuise: true })
    return { etat: 'epuise' }
  }
  if (resultat.etat === 'panne') return { etat: 'traduit', textes: [...textes], aVerifier: true }

  const traduits = [...resultat.textes]
  const rendu = textes.map((t) => (t === '' ? '' : (traduits.shift() as string)))
  await suivreUsage(d, d.traducteur)
  return { etat: 'traduit', textes: rendu, aVerifier: false }
}
