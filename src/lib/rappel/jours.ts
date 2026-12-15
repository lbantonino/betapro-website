import { LOCALE, type Langue } from '@/lib/i18n'
import { ajouterJours, jourSemaine, midiUtc, partiesBruxelles } from '@/lib/temps'
import { MOMENTS, NOMBRE_JOURS, SAMEDI, type Moment, type Periode } from './config'

/** Le dimanche de Pâques (algorithme de Meeus, calendrier grégorien). */
function paques(annee: number): string {
  const a = annee % 19
  const b = Math.floor(annee / 100)
  const c = annee % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const mois = Math.floor((h + l - 7 * m + 114) / 31)
  const jour = ((h + l - 7 * m + 114) % 31) + 1
  return `${annee}-${String(mois).padStart(2, '0')}-${String(jour).padStart(2, '0')}`
}

/** Les 10 jours fériés légaux de Belgique. */
export function joursFeriesBelges(annee: number): string[] {
  const p = paques(annee)
  return [
    `${annee}-01-01`,
    ajouterJours(p, 1),
    `${annee}-05-01`,
    ajouterJours(p, 39),
    ajouterJours(p, 50),
    `${annee}-07-21`,
    `${annee}-08-15`,
    `${annee}-11-01`,
    `${annee}-11-11`,
    `${annee}-12-25`,
  ]
}

function estOuvrable(date: string, absences: Periode[]): boolean {
  const js = jourSemaine(date)
  if (js === 7 || (js === 6 && !SAMEDI)) return false
  if (joursFeriesBelges(Number(date.slice(0, 4))).includes(date)) return false
  return !absences.some((a) => a.du <= date && date <= a.au)
}

/** Les moments encore possibles ce jour-là : un moment n'est plus proposé
    une fois son heure de début atteinte. */
export function momentsProposes(date: string, maintenant: Date): Moment[] {
  const p = partiesBruxelles(maintenant)
  if (date < p.date) return []
  if (date > p.date) return MOMENTS.map((m) => m.id)
  const minutes = p.heure * 60 + p.minute
  return MOMENTS.filter((m) => minutes < m.debut * 60).map((m) => m.id)
}

/** Les prochains jours ouvrables, aujourd'hui compris tant qu'il lui reste
    un moment. */
export function joursProposes(maintenant: Date, absences: Periode[] = []): string[] {
  const jours: string[] = []
  let date = partiesBruxelles(maintenant).date
  for (let i = 0; jours.length < NOMBRE_JOURS && i < 366; i++, date = ajouterJours(date, 1)) {
    if (!estOuvrable(date, absences)) continue
    if (momentsProposes(date, maintenant).length === 0) continue
    jours.push(date)
  }
  return jours
}

/** « Lundi 21 décembre », ou « lundi 21 décembre » dans une phrase. */
export function libelleJour(date: string, langue: Langue, majuscule = true): string {
  const texte = new Intl.DateTimeFormat(LOCALE[langue], {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(midiUtc(date))
  return majuscule ? texte.charAt(0).toLocaleUpperCase(LOCALE[langue]) + texte.slice(1) : texte
}
