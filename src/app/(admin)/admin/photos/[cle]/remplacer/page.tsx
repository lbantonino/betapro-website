import { notFound } from 'next/navigation'
import { FormulaireRemplacementReel } from '@/components/admin/FormulaireRemplacementReel'
import { dependancesTraduction } from '@/lib/admin/dependances'
import { exigerSession } from '@/lib/admin/serveur'
import { traductionEpuisee } from '@/lib/admin/traduction'
import { estCleImage } from '@/lib/photosSite/choix'

/* Le remplacement d'une photo fixe. Une clé inconnue donne la page 404. */
export default async function PageRemplacerPhoto({ params }: { params: Promise<{ cle: string }> }) {
  await exigerSession()
  const { cle } = await params
  if (!estCleImage(cle)) notFound()
  return <FormulaireRemplacementReel cle={cle} traductionEpuisee={await traductionEpuisee(dependancesTraduction())} />
}
