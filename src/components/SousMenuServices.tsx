'use client'

import Link from 'next/link'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import { motAutre, motCourant } from './liens'

type Props = { langue: Langue; libelle: string; href: string; courante: boolean; vignettes: ReactNode }

/* « Services » dans le menu du haut. À l'ouverture, un panneau plein, de
   la couleur de la barre (noir, ou rouge avec elle), se déroule depuis le
   haut de l'écran, sur toute sa largeur, derrière la barre, et montre un carré en photo par métier. Il s'ouvre au survol, au
   clic sur la flèche ou au clavier, et se ferme par Échap, en sortant du
   bandeau, en passant sur un autre lien ou en suivant un lien ; il reste
   ouvert quand on fait défiler, la barre restant en place. Page en cours :
   le mot et la flèche en rouge, ou en noir sur la barre rouge. Les carrés
   arrivent tout faits du serveur. */
export function SousMenuServices({ langue, libelle, href, courante, vignettes }: Props) {
  /* Ouvert par la souris qui passe, ou par un clic sur la flèche : le clic
     ne referme pas une liste que le survol vient d'ouvrir. */
  const [survol, setSurvol] = useState(false)
  const [clic, setClic] = useState(false)
  const ouvert = survol || clic
  const fermer = () => {
    setSurvol(false)
    setClic(false)
  }
  const bouton = useRef<HTMLButtonElement>(null)
  const element = useRef<HTMLLIElement>(null)
  const id = useId()

  /* Ouvert au survol, le panneau suit la souris dans tout le bandeau : il
     reste ouvert sur le fond du bandeau, pour aller en biais vers un carré,
     et se ferme hors du bandeau. Sur un autre lien, il se ferme si la
     souris s'y arrête un quart de seconde, pas si elle ne fait que passer. */
  useEffect(() => {
    if (!survol) return
    const li = element.current
    const bandeau = li?.closest('[data-entete]')
    let attente: number | undefined
    const suivre = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !li) return
      window.clearTimeout(attente)
      const cible = e.target as Element | null
      if (!cible || !bandeau?.contains(cible)) setSurvol(false)
      else if (!li.contains(cible) && cible.closest('a, button')) attente = window.setTimeout(() => setSurvol(false), 250)
    }
    document.addEventListener('pointerover', suivre)
    return () => {
      window.clearTimeout(attente)
      document.removeEventListener('pointerover', suivre)
    }
  }, [survol])

  /* Au toucher comme à la souris : toucher la page hors de « Services » et
     de son panneau le referme (sur tablette, le survol n'existe pas). */
  useEffect(() => {
    if (!ouvert) return
    const ailleurs = (e: PointerEvent) => {
      if (!element.current?.contains(e.target as Node | null)) fermer()
    }
    document.addEventListener('pointerdown', ailleurs)
    return () => document.removeEventListener('pointerdown', ailleurs)
  }, [ouvert])

  return (
    <li
      ref={element}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setSurvol(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) fermer()
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && ouvert) {
          fermer()
          bouton.current?.focus()
        }
      }}
    >
      <div
        className="flex min-h-10 items-center gap-0.5"
      >
        <Link
          href={href}
          aria-current={courante ? 'page' : undefined}
          className={`no-underline transition-colors ${courante ? motCourant : motAutre}`}
        >
          {libelle}
        </Link>
        <button
          ref={bouton}
          type="button"
          aria-expanded={ouvert}
          aria-controls={id}
          aria-label={TEXTES[langue].menu.afficherServices}
          onClick={() => setClic((c) => !c)}
          className={`inline-flex size-8 cursor-pointer items-center justify-center rounded-coin transition-colors ${
            courante ? motCourant : motAutre
          }`}
        >
          <svg
            aria-hidden="true"
            width="12"
            height="12"
            viewBox="0 0 14 14"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`transition-transform duration-200 ${ouvert ? 'rotate-180' : ''}`}
          >
            <path d="M3 5.25 7 9.25l4-4" />
          </svg>
        </button>
      </div>
      {/* Le panneau part du haut de l'écran, d'un bord à l'autre, derrière
          les liens de la barre, et descend jusque sous les carrés, alignés
          sur la largeur du site. */}
      <div
        id={id}
        hidden={!ouvert}
        onClick={(e) => {
          if ((e.target as Element).closest('a')) fermer()
        }}
        className="deroule-noir marges pointer-events-auto fixed inset-x-0 top-0 -z-10 max-h-dvh overflow-y-auto overscroll-contain bg-noir transition-colors duration-300 barre-rouge:bg-rouge pt-[calc(var(--barre)+24px)] pb-12"
      >
        <div className="conteneur">{vignettes}</div>
      </div>
    </li>
  )
}
