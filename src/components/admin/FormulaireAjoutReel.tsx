'use client'

import { publierAction, signerEnvoiAction } from '@/app/(admin)/admin/actions-realisations'
import type { Retour, Vers } from '@/lib/admin/ecrans'
import { reduirePhoto } from '@/lib/admin/reduction'
import { televerserPhoto } from '@/lib/photos/televerser'
import { FormulaireAjout, type Envoi } from './FormulaireAjout'

/* Le formulaire branché sur les vraies fonctions : les tests de
   FormulaireAjout lui en donnent de fausses. */
const envoiReel: Envoi = {
  signer: () => signerEnvoiAction('realisations'),
  preparer: reduirePhoto,
  televerser: (b, s) => televerserPhoto(b, s),
  publier: publierAction,
}

export function FormulaireAjoutReel({ traductionEpuisee, vers, retour }: { traductionEpuisee: boolean; vers: Vers; retour: Retour }) {
  return <FormulaireAjout traductionEpuisee={traductionEpuisee} envoyer={envoiReel} vers={vers} retour={retour} />
}
