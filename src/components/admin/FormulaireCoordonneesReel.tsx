'use client'

import { enregistrerCoordonneesAction } from '@/app/(admin)/admin/actions-coordonnees'
import type { Retour } from '@/lib/admin/ecrans'
import { FormulaireCoordonnees, type Actuelles } from './FormulaireCoordonnees'

/* Le formulaire branché sur la vraie action : les tests de
   FormulaireCoordonnees lui en donnent une fausse. */
export function FormulaireCoordonneesReel({
  actuelles,
  traductionEpuisee,
  retour,
}: {
  actuelles: Actuelles
  traductionEpuisee: boolean
  retour: Retour
}) {
  return (
    <FormulaireCoordonnees
      actuelles={actuelles}
      traductionEpuisee={traductionEpuisee}
      enregistrer={enregistrerCoordonneesAction}
      retour={retour}
    />
  )
}
