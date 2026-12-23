import { FormulaireAjoutReel } from '@/components/admin/FormulaireAjoutReel'
import { dependancesTraduction } from '@/lib/admin/dependances'
import { cibleDeVers, lireVers, retourVers } from '@/lib/admin/ecrans'
import { exigerSession } from '@/lib/admin/serveur'
import { traductionEpuisee } from '@/lib/admin/traduction'

/* Lu à neuf à chaque visite : l'état du quota de traduction change.
   ?vers=galerie ou ?vers=service&metier=<id> : l'écran d'où l'on vient, qui
   coche les bonnes cases et sert de retour ; sans rien de valide, le menu. */
export default async function PageAjouter({
  searchParams,
}: {
  searchParams: Promise<{ vers?: string | string[]; metier?: string | string[] }>
}) {
  await exigerSession()
  const p = await searchParams
  const vers = lireVers(p.vers, p.metier)
  return (
    <FormulaireAjoutReel
      traductionEpuisee={await traductionEpuisee(dependancesTraduction())}
      vers={vers}
      retour={retourVers(cibleDeVers(vers), 'menu')}
    />
  )
}
