export type Moment = 'matin' | 'midi' | 'apres-midi' | 'soir'

/* Les moments où Salvatore rappelle, en heures de Bruxelles. */
export const MOMENTS: { id: Moment; debut: number; fin: number }[] = [
  { id: 'matin', debut: 8, fin: 12 },
  { id: 'midi', debut: 12, fin: 14 },
  { id: 'apres-midi', debut: 14, fin: 18 },
  { id: 'soir', debut: 18, fin: 20 },
]

/** Le nombre de jours ouvrables proposés au client. */
export const NOMBRE_JOURS = 10

/** Le samedi est-il proposé ? Désactivé par défaut. */
export const SAMEDI = false

/** Une période d'absence de Salvatore, bornes comprises. */
export type Periode = { du: string; au: string }

export function estMoment(valeur: unknown): valeur is Moment {
  return MOMENTS.some((m) => m.id === valeur)
}
