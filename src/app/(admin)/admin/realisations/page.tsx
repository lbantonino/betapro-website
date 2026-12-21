import { redirect } from 'next/navigation'
import { estMetier } from '@/content/metiers'
import { cheminEcran } from '@/lib/admin/ecrans'

/* Ancienne adresse de « Mes réalisations » : mène à l'écran Réalisations, en gardant un filtre valide. */
export default async function PageRealisations({ searchParams }: { searchParams: Promise<{ metier?: string | string[] }> }) {
  const { metier } = await searchParams
  const filtre = typeof metier === 'string' && estMetier(metier) ? metier : null
  redirect(filtre ? `${cheminEcran('realisations')}?metier=${filtre}` : cheminEcran('realisations'))
}
