'use client'

import { useEffect, useEffectEvent, useState } from 'react'

export const PAS_UNE_PHOTO = 'Ce fichier n’est pas une photo.'

/* Beaucoup de navigateurs ne reconnaissent pas les photos d'iPhone (HEIC) :
   leur nom suffit. */
const NOM_DE_PHOTO = /\.(jpe?g|png|webp|avif|heic|heif)$/i
const estPhoto = (f: File) => f.type.startsWith('image/') || NOM_DE_PHOTO.test(f.name)

/* Le glisser-déposer depuis un dossier de l'ordinateur, sur toute la page : un
   fichier lâché à côté de la zone ne s'ouvre pas à la place de l'admin.
   surPhotos reçoit les photos, ou une liste vide si aucun fichier n'en est une.
   Rend vrai pendant le survol, pour éclairer la zone. */
export function useDepotPhotos(surPhotos: (photos: File[]) => void): boolean {
  const [survol, setSurvol] = useState(false)
  const recevoir = useEffectEvent(surPhotos)

  useEffect(() => {
    /* Du texte glissé d'un champ à l'autre reste l'affaire du navigateur. */
    const avecFichiers = (e: DragEvent) => e.dataTransfer?.types.includes('Files') ?? false
    /* Une image de la page tirée par mégarde compte, dans Chrome, comme un
       fichier : lâchée un peu plus loin, elle serait ajoutée une seconde fois. */
    function tirer(e: DragEvent) {
      if (avecFichiers(e) || e.target instanceof HTMLImageElement) e.preventDefault()
    }
    function survoler(e: DragEvent) {
      if (!avecFichiers(e)) return
      e.preventDefault()
      setSurvol(true)
    }
    function quitter(e: DragEvent) {
      if (e.relatedTarget === null) setSurvol(false)
    }
    function lacher(e: DragEvent) {
      if (!avecFichiers(e)) return
      e.preventDefault()
      setSurvol(false)
      recevoir(Array.from(e.dataTransfer!.files).filter(estPhoto))
    }
    window.addEventListener('dragstart', tirer)
    window.addEventListener('dragover', survoler)
    window.addEventListener('dragleave', quitter)
    window.addEventListener('drop', lacher)
    return () => {
      window.removeEventListener('dragstart', tirer)
      window.removeEventListener('dragover', survoler)
      window.removeEventListener('dragleave', quitter)
      window.removeEventListener('drop', lacher)
    }
  }, [])

  return survol
}
