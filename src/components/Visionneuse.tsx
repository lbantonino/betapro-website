'use client'

import { useEffect, useRef, useState } from 'react'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import type { Photo } from '@/lib/photos/types'
import { urlImage } from '@/lib/photos/url'
import { IconeFermer } from './Icones'

type Props = {
  photos: Photo[]
  indexDepart: number
  langue: Langue
  surFermer: () => void
}

const SEUIL_GLISSEMENT = 50

/* La photo en plein écran : précédente et suivante par les boutons, les
   flèches du clavier ou un glissement du doigt ; Échap ferme. Le focus
   reste dans la visionneuse tant qu'elle est ouverte. */
export function Visionneuse({ photos, indexDepart, langue, surFermer }: Props) {
  const t = TEXTES[langue].galerie
  const [index, setIndex] = useState(indexDepart)
  const boite = useRef<HTMLDivElement>(null)
  const fermer = useRef<HTMLButtonElement>(null)
  const departGlissement = useRef<number | null>(null)
  const photo = photos[index]
  const total = photos.length

  const aller = (pas: number) => setIndex((i) => (i + pas + total) % total)

  useEffect(() => {
    fermer.current?.focus()
    const debordement = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = debordement
    }
  }, [])

  useEffect(() => {
    const clavier = (e: KeyboardEvent) => {
      if (e.key === 'Escape') surFermer()
      else if (e.key === 'ArrowRight') setIndex((i) => (i + 1) % total)
      else if (e.key === 'ArrowLeft') setIndex((i) => (i - 1 + total) % total)
      else if (e.key === 'Tab' && boite.current) {
        const focusables = boite.current.querySelectorAll<HTMLElement>('button')
        const premier = focusables[0]
        const dernier = focusables[focusables.length - 1]
        if (e.shiftKey && document.activeElement === premier) {
          e.preventDefault()
          dernier.focus()
        } else if (!e.shiftKey && document.activeElement === dernier) {
          e.preventDefault()
          premier.focus()
        }
      }
    }
    document.addEventListener('keydown', clavier)
    return () => document.removeEventListener('keydown', clavier)
  }, [surFermer, total])

  const bouton =
    'inline-flex min-h-12 min-w-12 items-center justify-center rounded-coin px-4 text-base font-semibold text-white transition-colors hover:bg-white/10'

  return (
    <div
      ref={boite}
      role="dialog"
      aria-modal="true"
      aria-label={photo.titre[langue]}
      className="fixed inset-0 z-[70] flex touch-pan-y flex-col bg-black/95"
      onPointerDown={(e) => {
        departGlissement.current = e.clientX
      }}
      onPointerUp={(e) => {
        if (departGlissement.current === null) return
        const ecart = e.clientX - departGlissement.current
        departGlissement.current = null
        if (ecart <= -SEUIL_GLISSEMENT) aller(1)
        else if (ecart >= SEUIL_GLISSEMENT) aller(-1)
      }}
    >
      <div className="flex items-center justify-between px-[clamp(8px,2vw,24px)] py-2">
        <p className="m-0 px-2 text-[15px] text-texte-2" aria-live="polite">
          {index + 1} / {total}
        </p>
        <button ref={fermer} type="button" onClick={surFermer} aria-label={t.fermer} className={bouton}>
          <IconeFermer />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center px-[clamp(8px,4vw,56px)]">
        {/* eslint-disable-next-line @next/next/no-img-element -- images optimisées par Cloudinary */}
        <img
          key={photo.publicId}
          src={urlImage(photo.publicId, { largeur: 2000 })}
          alt={photo.legende[langue]}
          draggable={false}
          className="max-h-full max-w-full rounded-coin object-contain select-none"
        />
      </div>
      <div className="flex flex-wrap items-end justify-between gap-4 px-[clamp(16px,4vw,56px)] pt-4 pb-6">
        <div className="min-w-0 flex-1">
          <p className="titre m-0 text-[24px] leading-tight">{photo.titre[langue]}</p>
          <p className="m-0 mt-1 max-w-[640px] text-[15px] leading-[1.5] text-texte-2">{photo.legende[langue]}</p>
        </div>
        {total > 1 && (
          <div className="flex gap-2">
            <button type="button" onClick={() => aller(-1)} className={`${bouton} border border-bordure`}>
              {t.precedente}
            </button>
            <button type="button" onClick={() => aller(1)} className={`${bouton} border border-bordure`}>
              {t.suivante}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
