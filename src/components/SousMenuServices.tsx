'use client'

import Link from 'next/link'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import { SEUIL_REPLI } from './CadreEntete'
import { FOND_PANNEAU } from './fondBandeau'
import { useVerreLiquide } from './VerreLiquide'

type Props = { langue: Langue; libelle: string; href: string; courante: boolean; vignettes: ReactNode }

/* « Services » dans le menu du haut. À l'ouverture, le bandeau lui-même
   s'agrandit vers le bas et montre un carré en photo par métier, sur toute
   sa largeur. Il s'ouvre au survol, au clic sur la flèche ou au clavier,
   et se ferme par Échap, en sortant du bandeau, en passant sur un autre
   lien ou en suivant un lien. Les carrés arrivent tout faits du serveur. */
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
  const { cible: verre, filtre: filtreVerre, style: styleVerre } = useVerreLiquide<HTMLDivElement>()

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

  /* Dès qu'on fait défiler, la barre se replie dans le bouton ☰ : le
     panneau se ferme avec elle. */
  useEffect(() => {
    if (!ouvert) return
    const replier = () => {
      if (window.scrollY <= SEUIL_REPLI) return
      setSurvol(false)
      setClic(false)
    }
    window.addEventListener('scroll', replier, { passive: true })
    return () => window.removeEventListener('scroll', replier)
  }, [ouvert])

  return (
    <li
      ref={element}
      data-vers-menu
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
      <div className="flex items-center gap-1">
        <Link
          href={href}
          aria-current={courante ? 'page' : undefined}
          className={`relative py-1 no-underline transition-colors hover:text-white ${
            courante
              ? 'text-white after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-rouge'
              : 'text-white/70'
          }`}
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
          className="-mr-2 inline-flex size-8 cursor-pointer items-center justify-center rounded-coin text-white/70 transition-colors hover:text-white"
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
      {/* Le panneau couvre tout le bandeau, derrière ses liens, et descend
          en dessous : un seul fond, qui remplace celui du bandeau tant qu'il
          est ouvert. Les carrés commencent sous la hauteur du bandeau. */}
      {filtreVerre}
      <div
        ref={verre}
        id={id}
        hidden={!ouvert}
        style={styleVerre}
        onClick={(e) => {
          if ((e.target as Element).closest('a')) fermer()
        }}
        className={`deplie-bandeau absolute inset-x-0 top-0 -z-10 rounded-[20px] px-9 pt-(--bandeau) pb-9 ${FOND_PANNEAU}`}
      >
        {vignettes}
      </div>
    </li>
  )
}
