'use client'

import { enregistrerCoordonneesAction } from '@/app/(admin)/admin/actions-coordonnees'
import { FormulaireCoordonnees, type Actuelles } from './FormulaireCoordonnees'

/* Le formulaire branché sur la vraie action : les tests de
   FormulaireCoordonnees lui en donnent une fausse. */
export function FormulaireCoordonneesReel({ actuelles, traductionEpuisee }: { actuelles: Actuelles; traductionEpuisee: boolean }) {
  return (
    <FormulaireCoordonnees
      actuelles={actuelles}
      traductionEpuisee={traductionEpuisee}
      enregistrer={enregistrerCoordonneesAction}
    />
  )
}
