'use client'

import Link, { useLinkStatus } from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useRef, type ReactNode } from 'react'
import { METIERS } from '@/content/metiers'
import { cheminEcran, ecranDuService, type EcranAdmin } from '@/lib/admin/ecrans'
import { rubriqueActive, type Rubrique } from '@/lib/admin/navigation'

/* La colonne de navigation de l'admin, à gauche, sur ordinateur seulement : le
   téléphone garde son menu et ses retours. Les pages suivent l'ordre du site ;
   les 8 services se déplient quand on est dans les services, si la fenêtre est
   assez haute pour ne rien cacher du reste. */

const TRACES = {
  menu: <path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />,
  accueil: <path d="M4 11.5 12 5l8 6.5V20H4zM10 20v-5h4v5" />,
  /* Un appareil de briques. */
  services: <path d="M3 6h18v12H3zM3 12h18M9 6v6M15 12v6" />,
  realisations: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="9" cy="10" r="2" />
      <path d="m21 16-5-5-9 9" />
    </>
  ),
  contact: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3.5 6.5 8.5 6.5 8.5-6.5" />
    </>
  ),
  coordonnees: (
    <>
      <path d="M12 21s-6.5-5.9-6.5-11a6.5 6.5 0 0 1 13 0c0 5.1-6.5 11-6.5 11z" />
      <circle cx="12" cy="10" r="2.3" />
    </>
  ),
  corbeille: <path d="M5 7h14M10 4h4M7 7l1 13h8l1-13M10.5 11v5M13.5 11v5" />,
  site: <path d="M14 5h5v5M19 5l-8 8M18 14v5H5V6h5" />,
  sortie: <path d="M10 5H5v14h5M14.5 8l4 4-4 4M18.5 12H9" />,
  ajouter: <path d="M12 5v14M5 12h14" />,
} satisfies Record<string, ReactNode>

function Icone({ trace, className = '' }: { trace: keyof typeof TRACES; className?: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`flex-none ${className}`}>
      {TRACES[trace]}
    </svg>
  )
}

/* Chaque page est préparée à la demande : un point montre que le clic est pris. */
function EnRoute() {
  const { pending } = useLinkStatus()
  return (
    <span aria-hidden="true" className={`absolute top-1/2 right-2.5 size-1.5 -translate-y-1/2 rounded-full bg-white transition-opacity duration-150 ${pending ? 'opacity-100 delay-150' : 'opacity-0'}`} />
  )
}

type Courant = 'page' | 'true' | undefined

const classeEntree =
  'relative flex min-h-10 items-center gap-3 rounded-coin px-3 text-base no-underline focus-visible:-outline-offset-2! text-texte hover:text-white aria-[current]:bg-surface aria-[current]:text-white'

function Entree({ href, trace, courant, className = '', children }: { href: string; trace: keyof typeof TRACES; courant: Courant; className?: string; children: string }) {
  return (
    <Link href={href} prefetch={false} aria-current={courant} className={`${classeEntree} ${className}`}>
      <Icone trace={trace} className={courant ? 'text-rouge-survol' : ''} />
      {children}
      <EnRoute />
    </Link>
  )
}

const PAGES: { ecran: EcranAdmin & Rubrique; trace: keyof typeof TRACES; nom: string }[] = [
  { ecran: 'accueil', trace: 'accueil', nom: 'Accueil' },
  { ecran: 'services', trace: 'services', nom: 'Services' },
  { ecran: 'realisations', trace: 'realisations', nom: 'Réalisations' },
  { ecran: 'contact', trace: 'contact', nom: 'Contact' },
]

export function BarreAdmin({ prenom, email, deconnecter }: { prenom: string; email: string; deconnecter: () => Promise<void> }) {
  const chemin = usePathname()
  const active = rubriqueActive(chemin, useSearchParams().get('retour'))
  /* « page » : cet écran est ouvert ; « true » : une fiche ouverte depuis lui. */
  const courant = (rubrique: Rubrique, href: string): Courant => (active !== rubrique ? undefined : chemin === href ? 'page' : 'true')
  const dansUnService = active?.startsWith('services/') ?? false

  /* Sur un petit écran, la liste défile : l'entrée marquée reste visible. */
  const liste = useRef<HTMLElement>(null)
  useEffect(() => {
    liste.current?.querySelector('[aria-current]')?.scrollIntoView?.({ block: 'nearest' })
  }, [active])

  return (
    <aside className="sticky top-0 hidden h-dvh flex-col self-start px-4 pt-7 pb-5 lg:flex">
      <a
        href="#contenu"
        className="sr-only rounded-coin bg-white px-4 py-3 text-base font-semibold text-black no-underline focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-10"
      >
        Aller au contenu
      </a>

      <Link href="/admin" prefetch={false} className="flex min-h-10 items-center gap-2.5 self-start px-3 no-underline">
        {/* eslint-disable-next-line @next/next/no-img-element -- logo statique */}
        <img src="/logo/nom.webp" alt="BetaPro" width={168} height={25} className="h-[22px] w-auto" />
        <span className="font-titre text-[13px] font-medium tracking-[0.32em] text-texte-2 uppercase">Admin</span>
      </Link>

      <Link
        href="/admin/ajouter"
        prefetch={false}
        aria-current={courant('ajouter', '/admin/ajouter')}
        className="relative mt-6 flex min-h-[52px] items-center gap-3 rounded-coin bg-rouge px-3 text-base font-semibold text-white no-underline transition-colors hover:bg-rouge-survol"
      >
        <Icone trace="ajouter" />
        Ajouter des réalisations
        <EnRoute />
      </Link>

      <nav
        ref={liste}
        aria-label="Navigation de l'admin"
        className="mt-5 min-h-0 flex-1 overflow-y-auto pb-3 [mask-image:linear-gradient(to_bottom,#000_calc(100%-12px),transparent)] [scrollbar-width:none]"
      >
        <Entree href="/admin" trace="menu" courant={courant('menu', '/admin')}>
          Vue d’ensemble
        </Entree>

        <p id="barre-pages" className="m-0 mt-4 mb-1.5 px-3 text-sm text-texte-2">
          Pages du site
        </p>
        <ul aria-labelledby="barre-pages" className="m-0 flex list-none flex-col gap-0.5 p-0">
          {PAGES.map(({ ecran, trace, nom }) => (
            <li key={ecran}>
              {ecran === 'services' && dansUnService ? (
                /* Le fond est pour le service ouvert, juste en dessous, quand il est visible. */
                <Entree href={cheminEcran(ecran)} trace={trace} courant="true" className="haute:aria-[current]:bg-transparent">
                  {nom}
                </Entree>
              ) : (
                <Entree href={cheminEcran(ecran)} trace={trace} courant={courant(ecran, cheminEcran(ecran))}>
                  {nom}
                </Entree>
              )}
              {ecran === 'services' && (active === 'services' || dansUnService) && (
                <ul className="m-0 mt-0.5 mb-2 hidden list-none flex-col p-0 pl-8 haute:flex">
                  {METIERS.map((m) => {
                    const href = cheminEcran(ecranDuService(m.id))
                    return (
                      <li key={m.id}>
                        <Link
                          href={href}
                          prefetch={false}
                          aria-current={courant(ecranDuService(m.id), href)}
                          className="relative flex min-h-7 items-center rounded-coin px-3 py-0.5 text-[15px] leading-tight text-texte-2 no-underline hover:text-white focus-visible:-outline-offset-2! aria-[current]:bg-surface aria-[current]:text-white"
                        >
                          {m.nom.fr}
                          <EnRoute />
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              )}
            </li>
          ))}
        </ul>

        <ul className="m-0 mt-4 flex list-none flex-col gap-0.5 p-0">
          <li>
            <Entree href="/admin/coordonnees" trace="coordonnees" courant={courant('coordonnees', '/admin/coordonnees')}>
              Mes coordonnées
            </Entree>
          </li>
          <li>
            <Entree href="/admin/corbeille" trace="corbeille" courant={courant('corbeille', '/admin/corbeille')}>
              Corbeille
            </Entree>
          </li>
        </ul>
      </nav>

      <div className="flex flex-col pt-2">
        <a href="/fr" target="_blank" rel="noopener" className={classeEntree}>
          <Icone trace="site" />
          Voir le site<span className="sr-only"> (nouvel onglet)</span>
        </a>
        <p className="m-0 mt-3 flex flex-col px-3 pb-1.5 text-sm text-texte-2">
          <span className="text-base font-semibold text-white">{prenom}</span>
          <span className="truncate" title={email}>
            {email}
          </span>
        </p>
        <form action={deconnecter}>
          <button type="submit" className={`${classeEntree} w-full cursor-pointer border-0 bg-transparent font-texte`}>
            <Icone trace="sortie" />
            Se déconnecter
          </button>
        </form>
      </div>
    </aside>
  )
}
