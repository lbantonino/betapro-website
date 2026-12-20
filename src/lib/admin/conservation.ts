/* La corbeille et les photos fixes remplacées se gardent 30 jours : le temps
   de restaurer ou de revenir en arrière. Passé ce délai, l'entretien mensuel
   les efface, donc l'admin ne les propose plus : une seule règle pour les deux. */
export const DELAI_CONSERVATION = 30 * 24 * 60 * 60 * 1000

/** Vrai quand l'entretien mensuel effacerait cette date (ISO) aujourd'hui. */
export const conservationDepassee = (date: string, maintenant: Date): boolean =>
  maintenant.getTime() - new Date(date).getTime() >= DELAI_CONSERVATION
