import { BoutonCouper } from '@/components/admin/BoutonCouper'
import { CadreAdmin } from '@/components/admin/CadreAdmin'
import { personnesAutorisees } from '@/lib/admin/personnes'
import { couperDepuisLienAction } from '../actions-acces'

export default function PageCouper() {
  const prenomClient = personnesAutorisees().find((p) => p.role === 'client')?.prenom ?? 'le client'
  return (
    <CadreAdmin>
      <BoutonCouper action={couperDepuisLienAction} prenomClient={prenomClient} />
    </CadreAdmin>
  )
}
