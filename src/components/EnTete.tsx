import Link from 'next/link'
import { METIERS } from '@/content/metiers'
import { TEXTES } from '@/content/textes'
import { chemin } from '@/lib/routes'
import { liensMenu, pageDuMenu, type ContextePage } from './liens'
import { MenuMobile } from './MenuMobile'
import { SelecteurLangue } from './SelecteurLangue'
import { SousMenuServices } from './SousMenuServices'
import { VignetteMetier } from './VignetteMetier'

type Props = ContextePage & { galerieVisible: boolean }

/* L'en-tête : un bandeau noir translucide qui flotte en haut de l'écran,
   sur toutes les pages, et reste en place au défilement. Le flou est posé
   sur un calque à part : posé sur l'en-tête lui-même, il enfermerait le
   panneau plein écran du menu mobile dans le bandeau. « Services » ouvre un
   panneau d'un carré en photo par métier. */
export function EnTete({ langue, page, metier, galerieVisible }: Props) {
  const liens = liensMenu(langue, galerieVisible)
  const courante = pageDuMenu(page)
  const t = TEXTES[langue]
  const vignettes = (
    <ul className="m-0 grid list-none grid-cols-4 gap-2 p-0 tracking-normal lg:grid-cols-8">
      {METIERS.map((m) => (
        <li key={m.id}>
          <VignetteMetier
            metier={m}
            langue={langue}
            sizes="(min-width: 1024px) 160px, 25vw"
            className="aspect-square rounded-[10px]"
          />
        </li>
      ))}
    </ul>
  )
  return (
    <header className="marges fixed inset-x-0 top-0 z-40 pt-3 md:pt-4">
      {/* --bandeau : la hauteur du bandeau sur ordinateur, reprise par le
          panneau des services pour placer ses carrés juste en dessous. */}
      <div data-entete className="group/entete conteneur relative [--bandeau:84px]">
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-[14px] bg-black/40 shadow-[0_10px_30px_rgba(0,0,0,.25)] backdrop-blur-md group-has-[[data-ouvert]]/entete:invisible md:rounded-[18px]"
        />
        <div className="relative flex items-center justify-between gap-6 py-3.5 pr-3 pl-4 md:h-(--bandeau) md:py-0 md:pr-5 md:pl-7">
          <Link
            href={chemin('accueil', langue)}
            aria-label={t.menu.accueil}
            className="relative z-50 flex items-center gap-3 no-underline"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- logo statique */}
            <img src="/logo/monogramme.webp" alt="" width={30} height={46} className="h-9 w-auto md:h-11" />
            {/* eslint-disable-next-line @next/next/no-img-element -- logo statique */}
            <img src="/logo/nom.webp" alt="" width={115} height={17} className="h-[14px] w-auto md:h-[16px]" />
          </Link>
          <nav aria-label={t.menu.navigation} className="hidden md:block">
            <ul className="m-0 flex list-none items-center gap-8 p-0 text-[15px] font-medium tracking-[0.04em] lg:gap-10">
              {liens.map((l) =>
                l.page === 'services' ? (
                  <SousMenuServices
                    key={l.page}
                    langue={langue}
                    libelle={l.libelle}
                    href={l.href}
                    courante={l.page === courante}
                    vignettes={vignettes}
                  />
                ) : (
                  <li key={l.page}>
                    <Link
                      href={l.href}
                      aria-current={l.page === courante ? 'page' : undefined}
                      className={`relative py-1 no-underline transition-colors hover:text-white ${
                        l.page === courante
                          ? 'text-white after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-rouge'
                          : 'text-texte'
                      }`}
                    >
                      {l.libelle}
                    </Link>
                  </li>
                ),
              )}
            </ul>
          </nav>
          <div className="relative z-50 flex items-center gap-4">
            <SelecteurLangue langue={langue} page={page} metier={metier} />
            <MenuMobile langue={langue} liens={liens} courante={courante} />
          </div>
        </div>
      </div>
    </header>
  )
}
