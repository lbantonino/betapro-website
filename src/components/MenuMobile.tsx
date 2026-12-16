'use client'

import Link from 'next/link'
import { useEffect, useId, useRef, useState } from 'react'
import { METIERS } from '@/content/metiers'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import { chemin } from '@/lib/routes'
import { IconeFermer, IconeMenu } from './Icones'
import { lienRappel, type LienMenu } from './liens'

type Props = { langue: Langue; liens: LienMenu[]; courante: string }

/* Le menu des petits écrans : un bouton qui ouvre un panneau plein écran,
   fermé par Échap, par le bouton ou en suivant un lien. Les métiers sont
   listés sous « Services ». */
export function MenuMobile({ langue, liens, courante }: Props) {
  const [ouvert, setOuvert] = useState(false)
  const bouton = useRef<HTMLButtonElement>(null)
  const id = useId()
  const t = TEXTES[langue]

  useEffect(() => {
    if (!ouvert) return
    const fermerSurEchap = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOuvert(false)
        bouton.current?.focus()
      }
    }
    document.addEventListener('keydown', fermerSurEchap)
    const debordement = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', fermerSurEchap)
      document.body.style.overflow = debordement
    }
  }, [ouvert])

  return (
    <>
      <button
        ref={bouton}
        type="button"
        aria-expanded={ouvert}
        aria-controls={id}
        aria-label={ouvert ? t.menu.fermer : t.menu.ouvrir}
        onClick={() => setOuvert((o) => !o)}
        className="relative z-50 -mr-2.5 inline-flex size-11 items-center justify-center text-white md:hidden"
      >
        {ouvert ? <IconeFermer /> : <IconeMenu />}
      </button>
      <div
        id={id}
        hidden={!ouvert}
        className="fixed inset-0 z-40 overflow-y-auto bg-noir px-[clamp(16px,4vw,56px)] pt-28 pb-12 md:hidden"
      >
        <nav aria-label={t.menu.navigation}>
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {liens.map((l) => (
              <li key={l.page}>
                <Link
                  href={l.href}
                  aria-current={l.page === courante ? 'page' : undefined}
                  onClick={() => setOuvert(false)}
                  className="titre flex min-h-14 items-center border-b border-bordure text-[34px] leading-none no-underline"
                >
                  {l.libelle}
                </Link>
                {l.page === 'services' && (
                  <ul className="m-0 grid list-none grid-cols-1 gap-x-6 border-b border-bordure py-2 pl-0 min-[420px]:grid-cols-2">
                    {METIERS.map((m) => (
                      <li key={m.id}>
                        <Link
                          href={chemin('metier', langue, m.id)}
                          onClick={() => setOuvert(false)}
                          className="flex min-h-11 items-center gap-3 text-[15px] leading-tight text-texte no-underline hover:text-white"
                        >
                          <span aria-hidden="true" className="h-[3px] w-3 shrink-0 bg-rouge" />
                          {m.nom[langue]}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </nav>
        <Link
          href={lienRappel(langue)}
          onClick={() => setOuvert(false)}
          className="mt-10 flex min-h-[54px] items-center justify-center rounded-coin bg-rouge text-base font-semibold text-white no-underline hover:bg-rouge-survol"
        >
          {t.boutons.etreRappele}
        </Link>
      </div>
    </>
  )
}
