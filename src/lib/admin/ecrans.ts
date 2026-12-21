import type { CleImage } from '@/content/images'
import { estMetier, METIERS, metierParId, type MetierId } from '@/content/metiers'

/* Les écrans de l'admin rangés comme le site, et les endroits où s'affiche
   chaque photo fixe. Module sans code serveur : les écrans du navigateur
   l'importent directement. */

export type EcranAdmin = 'accueil' | 'services' | 'realisations' | 'contact' | `services/${MetierId}`
export type CibleRetour = EcranAdmin | 'menu'
export type Retour = { cible: CibleRetour; href: string; libelle: string }

const PRINCIPAUX = ['accueil', 'services', 'realisations', 'contact'] as const
const TITRES: Record<(typeof PRINCIPAUX)[number], string> = {
  accueil: 'Accueil',
  services: 'Services',
  realisations: 'Réalisations',
  contact: 'Contact',
}

export function ecranDuService(id: MetierId): EcranAdmin {
  return `services/${id}`
}

/* Une liste fermée : jamais de motif libre, donc jamais de lien hors de l'admin. */
const CIBLES: readonly string[] = ['menu', ...PRINCIPAUX, ...METIERS.map((m) => ecranDuService(m.id))]

export function estCibleRetour(s: unknown): s is CibleRetour {
  return typeof s === 'string' && CIBLES.includes(s)
}

export function cheminEcran(e: EcranAdmin): string {
  return `/admin/site/${e}`
}

function metierDeLEcran(e: EcranAdmin): MetierId | null {
  return e.startsWith('services/') ? (e.slice('services/'.length) as MetierId) : null
}

export function titreEcran(e: EcranAdmin): string {
  const metier = metierDeLEcran(e)
  return metier ? metierParId(metier).nom.fr : TITRES[e as (typeof PRINCIPAUX)[number]]
}

export function retourVers(retour: unknown, defaut: CibleRetour): Retour {
  const cible = estCibleRetour(retour) ? retour : defaut
  if (cible === 'menu') return { cible, href: '/admin', libelle: 'Menu' }
  return { cible, href: cheminEcran(cible), libelle: titreEcran(cible) }
}

/* Où va une photo ajoutée depuis un écran : la galerie, la page d'un service,
   ou rien de coché (ajout depuis le menu). */
export type Vers = { liste: 'galerie' } | { liste: 'service'; metier: MetierId } | null

export function lireVers(vers: unknown, metier: unknown): Vers {
  if (vers === 'galerie') return { liste: 'galerie' }
  if (vers === 'service' && typeof metier === 'string' && estMetier(metier)) return { liste: 'service', metier }
  return null
}

export function cibleDeVers(v: Vers): CibleRetour {
  if (v === null) return 'menu'
  return v.liste === 'galerie' ? 'realisations' : ecranDuService(v.metier)
}

export type Lieu = { ecran: EcranAdmin | null; texte: string }

const nomDe = (cle: CleImage) => {
  const m = METIERS.find((x) => x.image === cle)
  if (!m) throw new Error(`Aucun métier pour la photo ${cle}`)
  return m
}

/* Une photo de métier : tuile de l'accueil (sauf la rénovation complète, qui a
   sa carte), menu du site, page Services, haut de sa page. */
function lieuxMetier(cle: CleImage, debut: Lieu[]): Lieu[] {
  const m = nomDe(cle)
  return [
    ...debut,
    { ecran: null, texte: 'menu du site' },
    { ecran: 'services', texte: 'page Services' },
    { ecran: ecranDuService(m.id), texte: `haut de la page ${m.nom.fr}` },
  ]
}

const TUILE: Lieu = { ecran: 'accueil', texte: 'tuile de l’accueil' }
const UN_SEUL_SERVICE: Lieu = { ecran: 'accueil', texte: 'carte « Un seul service » de l’accueil' }

export const LIEUX: Record<CleImage, Lieu[]> = {
  heros: [
    { ecran: 'accueil', texte: 'haut de l’accueil (1re photo)' },
    { ecran: null, texte: 'aperçu quand on partage le site' },
  ],
  herosRenover: [{ ecran: 'accueil', texte: 'haut de l’accueil (2e photo)' }],
  herosFinir: [{ ecran: 'accueil', texte: 'haut de l’accueil (3e photo)' }],
  services: [
    { ecran: 'accueil', texte: 'carte « Construire » de l’accueil' },
    { ecran: 'services', texte: 'haut de la page Services' },
  ],
  realisations: [{ ecran: 'realisations', texte: 'haut de la page Réalisations' }],
  contact: [{ ecran: 'contact', texte: 'haut de la page Contact' }],
  rappel: [
    { ecran: 'accueil', texte: 'accueil' },
    { ecran: 'contact', texte: 'contact' },
    ...METIERS.map((m): Lieu => ({ ecran: ecranDuService(m.id), texte: `page ${m.nom.fr}` })),
  ],
  grosOeuvre: lieuxMetier('grosOeuvre', [TUILE, UN_SEUL_SERVICE]),
  toiture: lieuxMetier('toiture', [TUILE, UN_SEUL_SERVICE]),
  carrelage: lieuxMetier('carrelage', [TUILE, UN_SEUL_SERVICE]),
  plomberie: lieuxMetier('plomberie', [TUILE, UN_SEUL_SERVICE]),
  electricite: lieuxMetier('electricite', [TUILE, UN_SEUL_SERVICE]),
  plafonnage: lieuxMetier('plafonnage', [TUILE, UN_SEUL_SERVICE]),
  constructionNeuve: lieuxMetier('constructionNeuve', [TUILE]),
  renovationComplete: lieuxMetier('renovationComplete', [
    { ecran: 'accueil', texte: 'carte « Rénover » de l’accueil' },
    { ecran: 'accueil', texte: 'fond de la mosaïque de l’accueil' },
  ]),
}

/* Les textes des endroits, les pages de service regroupées quand il y en a au
   moins deux : « les N autres services » vu depuis un service, sinon « les N
   pages de service ». */
function textes(lieux: Lieu[], depuisUnService: boolean): string[] {
  const services = lieux.filter((l) => l.ecran !== null && metierDeLEcran(l.ecran) !== null)
  if (services.length < 2) return lieux.map((l) => l.texte)
  const groupe = depuisUnService ? `les ${services.length} autres services` : `les ${services.length} pages de service`
  const premier = lieux.indexOf(services[0])
  return lieux.flatMap((l, i) => (i === premier ? [groupe] : services.includes(l) ? [] : [l.texte]))
}

export function aussiSur(cle: CleImage, ecran: EcranAdmin): string | null {
  const reste = LIEUX[cle].filter((l) => l.ecran !== ecran)
  if (reste.length === 0) return null
  return `Aussi sur : ${textes(reste, metierDeLEcran(ecran) !== null).join(', ')}`
}

export function ouEst(cle: CleImage): string {
  const t = textes(LIEUX[cle], false).join(', ')
  return t.charAt(0).toUpperCase() + t.slice(1)
}

export function ecranPrincipal(cle: CleImage): EcranAdmin {
  const lieu = LIEUX[cle].find((l) => l.ecran !== null)
  if (!lieu?.ecran) throw new Error(`Aucun écran pour la photo ${cle}`)
  return lieu.ecran
}

export function clesDeLEcran(e: EcranAdmin): CleImage[] {
  return (Object.keys(LIEUX) as CleImage[]).filter((cle) => LIEUX[cle].some((l) => l.ecran === e))
}

/* Le métier d'une adresse /admin/site/services/<id> : seulement un métier connu. */
export function metierDeLAdresse(s: string): MetierId | null {
  return estMetier(s) ? s : null
}
