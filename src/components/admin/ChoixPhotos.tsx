'use client'

import type { ChangeEvent } from 'react'

const classeChoix =
  'flex min-h-[52px] cursor-pointer items-center justify-center gap-2 rounded-coin border border-bordure-champ bg-surface text-base font-medium text-white has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-white has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60'

/* Le choix des photos. Sur téléphone : la galerie ou l'appareil photo. Sur
   ordinateur : une zone où les glisser, qui ouvre aussi un dossier au clic.
   survol : des fichiers passent au-dessus de la page (useDepotPhotos).
   compact : une zone plus basse, quand elle n'est plus le premier geste. */
export function ChoixPhotos({
  plusieurs = false,
  compact = false,
  desactive = false,
  survol,
  onChoix,
}: {
  plusieurs?: boolean
  compact?: boolean
  desactive?: boolean
  survol: boolean
  onChoix: (photos: File[]) => void
}) {
  function choisir(e: ChangeEvent<HTMLInputElement>) {
    const photos = Array.from(e.target.files ?? [])
    /* Permet de rechoisir la même photo juste après. */
    e.target.value = ''
    if (photos.length > 0) onChoix(photos)
  }

  return (
    <div className="grid grid-cols-2 gap-2.5 lg:block">
      <label
        className={`${classeChoix} lg:flex-col lg:gap-3 lg:border-2 lg:border-dashed lg:px-6 lg:text-center lg:text-lg lg:transition-colors ${
          compact ? 'lg:min-h-[128px]' : 'lg:min-h-[220px]'
        } ${survol ? 'lg:border-white' : 'lg:bg-transparent lg:hover:border-texte-2'}`}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="lg:size-8 lg:[stroke-width:1.4]">
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <circle cx="9" cy="10" r="2" />
          <path d="m21 16-5-5-9 9" />
        </svg>
        <span className="lg:hidden">Galerie</span>
        <span className="hidden lg:block">
          {survol
            ? plusieurs
              ? 'Lâchez vos photos'
              : 'Lâchez la photo'
            : plusieurs
              ? 'Glissez vos photos ici, ou cliquez pour les choisir'
              : 'Glissez une photo ici, ou cliquez pour la choisir'}
        </span>
        <input type="file" accept="image/*" multiple={plusieurs} onChange={choisir} disabled={desactive} aria-label="Choisir dans la galerie" className="sr-only" />
      </label>
      <label className={`${classeChoix} lg:hidden`}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
          <circle cx="12" cy="13" r="3.5" />
        </svg>
        Appareil photo
        <input type="file" accept="image/*" capture="environment" onChange={choisir} disabled={desactive} aria-label="Prendre une photo" className="sr-only" />
      </label>
    </div>
  )
}
