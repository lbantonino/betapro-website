/* Le site compte les jours et les heures à Bruxelles, quel que soit le
   fuseau du serveur ou du navigateur. Les dates AAAA-MM-JJ se calculent à
   midi UTC : aucun changement d'heure ne peut les faire glisser d'un jour. */
export const FUSEAU = 'Europe/Brussels'

const FORMAT_BRUXELLES = new Intl.DateTimeFormat('en-GB', {
  timeZone: FUSEAU,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

export type PartiesBruxelles = { date: string; heure: number; minute: number; jourSemaine: number }

export function partiesBruxelles(instant: Date): PartiesBruxelles {
  const p = Object.fromEntries(FORMAT_BRUXELLES.formatToParts(instant).map((x) => [x.type, x.value]))
  const date = `${p.year}-${p.month}-${p.day}`
  return { date, heure: Number(p.hour), minute: Number(p.minute), jourSemaine: jourSemaine(date) }
}

export function midiUtc(date: string): Date {
  const [a, m, j] = date.split('-').map(Number)
  return new Date(Date.UTC(a, m - 1, j, 12))
}

export function ajouterJours(date: string, n: number): string {
  const d = midiUtc(date)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** Le jour de la semaine d'une date AAAA-MM-JJ, de 1 (lundi) à 7 (dimanche). */
export function jourSemaine(date: string): number {
  return midiUtc(date).getUTCDay() || 7
}
