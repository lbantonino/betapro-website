'use client'

import { remplacerAction } from '@/app/(admin)/admin/actions-photos'
import { signerEnvoiAction } from '@/app/(admin)/admin/actions-realisations'
import { reduirePhoto } from '@/lib/admin/reduction'
import { televerserPhoto } from '@/lib/photos/televerser'
import type { CleImage } from '@/content/images'
import { FormulaireRemplacement, type Envoi, type PhotoChoisissable } from './FormulaireRemplacement'

/* Le formulaire branché sur les vraies fonctions : les tests de
   FormulaireRemplacement lui en donnent de fausses. */
const envoiReel: Envoi = {
  signer: () => signerEnvoiAction('site'),
  preparer: reduirePhoto,
  televerser: (b, s) => televerserPhoto(b, s),
  remplacer: remplacerAction,
}

export function FormulaireRemplacementReel({
  cle,
  traductionEpuisee,
  mesPhotos,
  ouvrirMesPhotos,
}: {
  cle: CleImage
  traductionEpuisee: boolean
  mesPhotos: PhotoChoisissable[]
  ouvrirMesPhotos: boolean
}) {
  return (
    <FormulaireRemplacement
      cle={cle}
      traductionEpuisee={traductionEpuisee}
      envoyer={envoiReel}
      mesPhotos={mesPhotos}
      ouvrirMesPhotos={ouvrirMesPhotos}
    />
  )
}
