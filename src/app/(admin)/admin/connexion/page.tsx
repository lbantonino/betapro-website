import { CadreAdmin } from '@/components/admin/CadreAdmin'
import { FormulaireConnexion } from '@/components/admin/FormulaireConnexion'
import { demanderLienAction } from '../actions-acces'

export default function PageConnexion() {
  return (
    <CadreAdmin>
      <FormulaireConnexion action={demanderLienAction} />
    </CadreAdmin>
  )
}
