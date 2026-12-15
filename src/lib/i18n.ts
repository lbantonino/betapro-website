export type Langue = 'fr' | 'nl'

export const LANGUES: Langue[] = ['fr', 'nl']

export const LOCALE: Record<Langue, 'fr-BE' | 'nl-BE'> = {
  fr: 'fr-BE',
  nl: 'nl-BE',
}

export function estLangue(valeur: unknown): valeur is Langue {
  return valeur === 'fr' || valeur === 'nl'
}
