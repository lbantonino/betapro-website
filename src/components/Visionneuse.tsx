'use client'

import { useEffect, useRef, useState } from 'react'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import type { Photo } from '@/lib/photos/types'
import { srcSetImage, urlImage } from '@/lib/photos/url'
import { IconeFermer } from './Icones'

type Props = {
  photos: Photo[]
  indexDepart: number
  langue: Langue
  surFermer: () => void
}

const SEUIL_GLISSEMENT = 50
const LARGEURS = [800, 1200, 1600, 2000]
const TAILLES = '(min-width: 1024px) 66vw, 100vw'

/* Pour une grille de photos : quelle photo est ouverte, et le bouton qui
   l'a ouverte, qui reprend le focus à la fermeture. */
export function useVisionneuse() {
  const [ouverte, setOuverte] = useState<number | null>(null)
  const declencheur = useRef<HTMLElement | null>(null)
  return {
    ouverte,
    ouvrir(index: number, bouton: HTMLElement) {
      declencheur.current = bouton
      setOuverte(index)
    },
    fermer() {
      setOuverte(null)
      declencheur.current?.focus()
    },
  }
}

/* La photo en plein écran, avec son titre et sa légende à droite (en
   dessous sur téléphone). On passe d'une photo à l'autre par les flèches,
   les flèches du clavier ou un glissement du doigt ; Échap ferme. Les
   flèches ne bougent pas d'une photo à l'autre, quel que soit son format :
   sur ordinateur, aux bords de l'espace de la photo ; sur téléphone, en bas
   de l'écran, sous le pouce. Le focus reste dans la visionneuse tant
   qu'elle est ouverte. */
export function Visionneuse({ photos, indexDepart, langue, surFermer }: Props) {
  const t = TEXTES[langue].galerie
  const [index, setIndex] = useState(indexDepart)
  const boite = useRef<HTMLDivElement>(null)
  const fermer = useRef<HTMLButtonElement>(null)
  const departGlissement = useRef<number | null>(null)
  const photo = photos[index]
  const total = photos.length

  const aller = (pas: number) => setIndex((i) => (i + pas + total) % total)

  /* Les photos voisines se chargent pendant qu'on regarde celle-ci. */
  useEffect(() => {
    for (const pas of [1, -1]) {
      const voisine = photos[(index + pas + total) % total]
      const img = new Image()
      img.sizes = TAILLES
      img.srcset = srcSetImage(voisine.publicId, LARGEURS)
    }
  }, [index, photos, total])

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

  const fleche =
    'fixed bottom-5 z-10 flex size-14 cursor-pointer items-center justify-center rounded-full bg-white/12 text-white shadow-[0_6px_20px_rgba(0,0,0,.35)] backdrop-blur-sm transition-colors hover:bg-rouge lg:absolute lg:top-1/2 lg:bottom-auto lg:-translate-y-1/2 lg:bg-black/60'
  const ratio = photo.largeur > 0 && photo.hauteur > 0 ? photo.largeur / photo.hauteur : 4 / 3

  return (
    <div
      ref={boite}
      role="dialog"
      aria-modal="true"
      aria-label={photo.titre[langue]}
      className="fixed inset-0 z-[70] flex touch-pan-y flex-col bg-noir"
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
        <button
          ref={fermer}
          type="button"
          onClick={surFermer}
          aria-label={t.fermer}
          className="inline-flex size-12 cursor-pointer items-center justify-center rounded-coin text-white transition-colors hover:bg-white/10"
        >
          <IconeFermer />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col justify-center gap-6 overflow-y-auto px-[clamp(12px,3vw,48px)] pb-28 lg:flex-row lg:items-center lg:gap-12 lg:overflow-visible lg:pb-10">
        {/* La photo, à sa taille dans l'espace libre (sur téléphone, au plus
            62 % de la hauteur, la légende juste en dessous). */}
        <div className="relative flex shrink-0 justify-center lg:min-h-0 lg:flex-1 lg:items-center lg:self-stretch lg:[container-type:size]">
          <div
            className="relative w-[min(100%,calc(62svh*var(--ratio)))] lg:w-[min(100cqw,calc(100cqh*var(--ratio)))]"
            style={{ aspectRatio: `${ratio}`, ['--ratio' as string]: ratio }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- images optimisées par Cloudinary */}
            <img
              key={photo.publicId}
              src={urlImage(photo.publicId, { largeur: 2000 })}
              srcSet={srcSetImage(photo.publicId, LARGEURS)}
              sizes={TAILLES}
              alt={photo.legende[langue] || photo.titre[langue]}
              draggable={false}
              className="absolute inset-0 h-full w-full rounded-coin bg-surface object-cover select-none"
            />
          </div>
          {total > 1 && (
            <>
              <button
                type="button"
                onClick={() => aller(-1)}
                aria-label={t.precedente}
                className={`${fleche} left-5 lg:left-4`}
              >
                <Chevron sens="gauche" />
              </button>
              <button
                type="button"
                onClick={() => aller(1)}
                aria-label={t.suivante}
                className={`${fleche} right-5 lg:right-4`}
              >
                <Chevron sens="droite" />
              </button>
            </>
          )}
        </div>
        {/* Le titre et, s'il y en a une, la légende écrite dans l'admin. */}
        <div className="shrink-0 lg:w-[340px] xl:w-[380px]">
          <h2 className="titre m-0 text-[26px] leading-[1.05] md:text-[34px]">{photo.titre[langue]}</h2>
          <div aria-hidden="true" className="my-4 h-[3px] w-12 bg-rouge md:my-5" />
          {photo.legende[langue] && (
            <p className="m-0 max-w-[640px] text-[16px] leading-[1.6] whitespace-pre-line text-texte md:text-[17px]">
              {photo.legende[langue]}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

function Chevron({ sens }: { sens: 'gauche' | 'droite' }) {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={sens === 'gauche' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
    </svg>
  )
}
