import { FormulaireAjoutReel } from '@/components/admin/FormulaireAjoutReel'
import { dependancesTraduction } from '@/lib/admin/dependances'
import { exigerSession } from '@/lib/admin/serveur'
import { traductionEpuisee } from '@/lib/admin/traduction'

/* Lu à neuf à chaque visite : l'état du quota de traduction change. */
export default async function PageAjouter() {
  await exigerSession()
  return <FormulaireAjoutReel traductionEpuisee={await traductionEpuisee(dependancesTraduction())} />
}
