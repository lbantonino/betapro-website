import Link from 'next/link'
import { METIERS } from '@/content/metiers'
import { TEXTES } from '@/content/textes'
import type { ImagesSite } from '@/lib/photosSite/choix'
import { chemin } from '@/lib/routes'
import { CadreEntete } from './CadreEntete'
import { liensMenu, pageDuMenu, type ContextePage } from './liens'
import { MenuPleinEcran } from './MenuPleinEcran'
import { RangeeGlissable } from './RangeeGlissable'
import { SelecteurLangue } from './SelecteurLangue'
import { SousMenuServices } from './SousMenuServices'
import { VignetteMetier } from './VignetteMetier'

type Props = ContextePage & { galerieVisible: boolean; images: ImagesSite }

/* L'en-tête : sans fond, posé sur la page, en haut de l'écran, sur toutes
   les pages, alignée sur la largeur du site : le logo commence au même
   bord que le titre du héros. Sur ordinateur, tout en haut : le logo,
   Accueil, Services, Réalisations, Contact et FR / NL ; sur téléphone, le
   logo et le bouton ☰. Dès qu'on fait défiler, les liens et FR / NL filent
   vers la droite et se fondent dans le bouton ☰ (CadreEntete) ; le logo
   reste, et un voile noir et flou en haut de l'écran garde le logo et le
   bouton bien lisibles. Tout en haut, les liens reviennent. « Services » déroule un
   panneau noir sur toute la largeur de l'écran ; le bouton ☰ ouvre un
   menu noir plein écran (MenuPleinEcran). Hors des liens et des
   panneaux, la barre laisse passer les clics vers la page. */
export function EnTete({ langue, page, metier, galerieVisible, images }: Props) {
  const liens = liensMenu(langue, galerieVisible)
  const courante = pageDuMenu(page)
  const t = TEXTES[langue]
  const vignette = (m: (typeof METIERS)[number], sizes: string, className: string) => (
    <VignetteMetier metier={m} langue={langue} images={images} sizes={sizes} className={className} />
  )
  const vignettes = (
    <ul className="m-0 grid list-none grid-cols-4 gap-2 p-0 tracking-normal lg:grid-cols-8">
      {METIERS.map((m) => (
        <li key={m.id}>{vignette(m, '(min-width: 1024px) 160px, 25vw', 'aspect-square rounded-[10px]')}</li>
      ))}
    </ul>
  )
  /* Dans le menu plein écran : sur téléphone, une rangée à faire défiler du
     doigt, d'un bord à l'autre de l'écran, avec « Nos 8 métiers »,
     « Glissez → » et une barre qui avance (RangeeGlissable) ; on en voit
     deux et demie, la troisième coupée annonce la suite. Une grille de 4
     sur 2 dès la tablette. */
  const vignettesMenu = (
    <RangeeGlissable titre={t.menu.metiers} indice={t.menu.glisser}>
      <ul className="m-0 flex list-none snap-x snap-mandatory scroll-px-[clamp(16px,4vw,56px)] gap-2 overflow-x-auto px-[clamp(16px,4vw,56px)] py-0 [scrollbar-width:none] md:grid md:grid-cols-4 md:gap-3 md:overflow-visible md:px-0">
        {METIERS.map((m) => (
          <li key={m.id} className="w-[min(calc((100vw-32px)/2.5),200px)] shrink-0 snap-start md:w-auto">
            {vignette(m, '(min-width: 1024px) 190px, (min-width: 768px) 22vw, 200px', 'aspect-square rounded-[10px]')}
          </li>
        ))}
      </ul>
    </RangeeGlissable>
  )
  return (
    <header className="marges pointer-events-none fixed inset-x-0 top-0 z-40 pt-3 md:pt-4 [&_:is(a,button)]:pointer-events-auto">
      {/* --bandeau : la hauteur de la barre, reprise par les panneaux qui
          s'ouvrent pour placer leur contenu juste en dessous. */}
      <CadreEntete className="conteneur relative [--bandeau:72px] md:[--bandeau:96px]">
        <div aria-hidden="true" className="voile-haut">
          <span />
          <span />
          <span />
          <span />
        </div>
        <div className="relative flex h-(--bandeau) items-center justify-between gap-6 [text-shadow:0_1px_10px_rgb(0_0_0/0.45)]">
          <Link
            href={chemin('accueil', langue)}
            aria-label={t.menu.accueil}
            className="flex items-center gap-2.5 no-underline md:gap-3"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- logo statique */}
            <img src="/logo/monogramme.webp" alt="" width={30} height={46} className="h-8 w-auto md:h-9" />
            {/* eslint-disable-next-line @next/next/no-img-element -- logo statique */}
            <img src="/logo/nom.webp" alt="" width={115} height={17} className="h-[12px] w-auto md:h-[14px]" />
          </Link>
          <nav aria-label={t.menu.navigation} className="hidden md:block">
            <ul className="m-0 flex list-none items-center gap-8 p-0 text-[15px] font-semibold tracking-[0.03em] lg:gap-11">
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
                  <li key={l.page} data-vers-menu>
                    <Link
                      href={l.href}
                      aria-current={l.page === courante ? 'page' : undefined}
                      className={`relative py-1 no-underline transition-colors hover:text-white ${
                        l.page === courante
                          ? 'text-white after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-rouge'
                          : 'text-white/70'
                      }`}
                    >
                      {l.libelle}
                    </Link>
                  </li>
                ),
              )}
            </ul>
          </nav>
          <div className="flex items-center gap-4">
            <div data-vers-menu className="hidden md:-mr-2 md:block">
              <SelecteurLangue langue={langue} page={page} metier={metier} />
            </div>
            <MenuPleinEcran
              langue={langue}
              liens={liens}
              courante={courante}
              vignettes={vignettesMenu}
              langues={<SelecteurLangue langue={langue} page={page} metier={metier} />}
            />
          </div>
        </div>
      </CadreEntete>
    </header>
  )
}
