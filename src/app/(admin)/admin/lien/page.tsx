import { BoutonLien } from '@/components/admin/BoutonLien'
import { CadreAdmin } from '@/components/admin/CadreAdmin'
import { ouvrirSessionAction } from '../actions-acces'

export default function PageLien() {
  return (
    <CadreAdmin>
      <BoutonLien action={ouvrirSessionAction} />
    </CadreAdmin>
  )
}
