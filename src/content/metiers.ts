import type { Langue } from '@/lib/i18n'

export type MetierId =
  | 'gros-oeuvre'
  | 'toiture'
  | 'carrelage'
  | 'plomberie-chauffage'
  | 'electricite'
  | 'plafonnage-peinture-isolation'
  | 'construction-neuve'
  | 'renovation-complete'

export type Metier = {
  id: MetierId
  slug: Record<Langue, string>
}

export const METIERS: Metier[] = [
  { id: 'gros-oeuvre', slug: { fr: 'gros-oeuvre-maconnerie', nl: 'ruwbouw-metselwerk' } },
  { id: 'toiture', slug: { fr: 'toiture', nl: 'dakwerken' } },
  { id: 'carrelage', slug: { fr: 'carrelage', nl: 'tegelwerk' } },
  { id: 'plomberie-chauffage', slug: { fr: 'plomberie-chauffage', nl: 'sanitair-verwarming' } },
  { id: 'electricite', slug: { fr: 'electricite', nl: 'elektriciteit' } },
  {
    id: 'plafonnage-peinture-isolation',
    slug: { fr: 'plafonnage-peinture-isolation', nl: 'pleisterwerk-schilderwerk-isolatie' },
  },
  { id: 'construction-neuve', slug: { fr: 'construction-neuve', nl: 'nieuwbouw' } },
  { id: 'renovation-complete', slug: { fr: 'renovation-complete', nl: 'totaalrenovatie' } },
]

export function metierParId(id: MetierId): Metier {
  const metier = METIERS.find((m) => m.id === id)
  if (!metier) throw new Error(`Métier inconnu : ${id}`)
  return metier
}
