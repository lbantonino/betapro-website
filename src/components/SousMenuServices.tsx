'use client'

import Link from 'next/link'
import { useId, useRef, useState } from 'react'
import { METIERS } from '@/content/metiers'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import { chemin } from '@/lib/routes'

type Props = { langue: Langue; libelle: string; href: string; courante: boolean }

/* « Services » dans le menu du haut, avec la liste des métiers en dessous.
   Elle s'ouvre au survol, au clic sur la flèche ou au clavier, et se ferme
   par Échap, en sortant du menu ou en suivant un lien. */
export function SousMenuServices({ langue, libelle, href, courante }: Props) {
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
    <li
      className="relative"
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
      {/* Le haut transparent du panneau fait le pont avec le lien : la
          souris passe de l'un à l'autre sans que la liste se ferme. */}
      <div id={id} hidden={!ouvert} className="absolute top-full left-1/2 w-[320px] -translate-x-1/2 pt-8">
        <ul className="m-0 list-none rounded-coin border border-white/10 bg-black/85 p-2 tracking-normal shadow-[0_18px_40px_rgba(0,0,0,.45)] backdrop-blur-md">
          {METIERS.map((m) => (
            <li key={m.id}>
              <Link
                href={chemin('metier', langue, m.id)}
                onClick={fermer}
                className="flex min-h-11 items-center gap-3 rounded-coin px-3.5 text-[15px] text-texte no-underline transition-colors hover:bg-white/8 hover:text-white"
              >
                <span aria-hidden="true" className="h-[3px] w-3 shrink-0 bg-rouge" />
                {m.nom[langue]}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </li>
  )
}
