'use client'

import Link from 'next/link'
import { useId, useRef, useState, type ReactNode } from 'react'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'

type Props = { langue: Langue; libelle: string; href: string; courante: boolean; vignettes: ReactNode }

/* « Services » dans le menu du haut, avec, en dessous et sur toute la
   largeur du bandeau, un carré en photo par métier. Le panneau s'ouvre au
   survol, au clic sur la flèche ou au clavier, et se ferme par Échap, en
   sortant du menu ou en suivant un lien. Les carrés arrivent tout faits du
   serveur. */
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
  const id = useId()
  return (
    /* Le panneau se place sous le bandeau entier, pas sous le lien. Le
       lien occupe toute la hauteur du bandeau : la souris descend vers le
       panneau sans quitter le menu. */
    <li
      className="md:-my-5 md:py-5"
      onPointerEnter={(e) => e.pointerType === 'mouse' && setSurvol(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && fermer()}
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
              : 'text-texte'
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
          className="-mr-2 inline-flex size-8 cursor-pointer items-center justify-center rounded-coin text-texte transition-colors hover:text-white"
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
      {/* Le haut transparent du panneau remonte un peu dans le bandeau et
          fait le pont avec le lien : la souris descend sans le fermer. */}
      <div
        id={id}
        hidden={!ouvert}
        onClick={(e) => {
          if ((e.target as Element).closest('a')) fermer()
        }}
        className="absolute inset-x-0 top-[calc(100%-12px)] pt-[22px]"
      >
        <div className="rounded-[18px] bg-black/80 p-2.5 shadow-[0_24px_50px_rgba(0,0,0,.5)] backdrop-blur-md">
          {vignettes}
        </div>
      </div>
    </li>
  )
}
