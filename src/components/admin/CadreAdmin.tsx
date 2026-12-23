import type { ReactNode } from 'react'
import { IMAGES } from '@/content/images'
import { TEXTES } from '@/content/textes'
import { urlImage } from '@/lib/photos/url'

/* Le cadre des écrans de connexion : le logo et « Admin » en haut, le
   contenu au milieu, « Accès réservé à BetaPro » en bas. Sur ordinateur, cette
   colonne passe à gauche et la première photo du site remplit le reste.
   interieur : l'écran s'affiche dans l'espace connecté ; sur ordinateur, la
   colonne de navigation porte déjà le logo, il ne reste que le message. */
export function CadreAdmin({ interieur = false, children }: { interieur?: boolean; children: ReactNode }) {
  const seulementTelephone = interieur ? 'lg:hidden' : ''
  const colonne = (
    <main
      className={`mx-auto flex min-h-dvh w-full max-w-[440px] flex-col px-6 ${interieur ? 'lg:max-w-[520px] lg:px-0 lg:pt-[14vh]' : 'lg:max-w-[560px] lg:px-14 xl:px-20'}`}
    >
      <div className={`flex flex-col items-center gap-3.5 pt-[72px] lg:flex-row lg:gap-4 lg:pt-12 ${seulementTelephone}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- logo statique */}
        <img src="/logo/monogramme.webp" alt="" width={43} height={64} className="h-16 w-auto lg:h-12" />
        {/* eslint-disable-next-line @next/next/no-img-element -- logo statique */}
        <img src="/logo/nom.webp" alt="BetaPro" width={168} height={25} className="h-auto w-[168px] lg:w-[148px]" />
        <p className="m-0 font-titre text-[13px] font-medium tracking-[0.32em] text-texte-2 uppercase">Admin</p>
      </div>

      <div className={`mt-14 flex flex-col gap-5 ${interieur ? 'lg:mt-0' : 'lg:my-auto lg:py-12'}`}>{children}</div>

      <p className={`mt-auto flex items-center justify-center gap-2 pt-8 pb-7 text-[13px] text-texte-2 lg:mt-0 lg:justify-start lg:pt-0 lg:pb-10 lg:text-sm ${seulementTelephone}`}>
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="5" y="11" width="14" height="10" rx="2" />
          <path d="M8 11V8a4 4 0 0 1 8 0v3" />
        </svg>
        Accès réservé à BetaPro
      </p>
    </main>
  )
  if (interieur) return colonne

  const { publicId, position } = IMAGES.heros
  const photo = (largeur: number) => urlImage(publicId, { largeur, hauteur: Math.round(largeur * 0.9), sansRecadrage: Boolean(position) })
  return (
    <div className="lg:grid lg:grid-cols-[minmax(480px,5fr)_7fr]">
      {colonne}
      {/* Un décor : caché aux lecteurs d'écran, et jamais chargé sur téléphone. */}
      <div aria-hidden="true" className="sticky top-0 hidden h-dvh lg:block">
        {/* eslint-disable-next-line @next/next/no-img-element -- photo Cloudinary, hors du composant du site */}
        <img
          src={photo(1000)}
          srcSet={`${photo(1000)} 1x, ${photo(2000)} 2x`}
          alt=""
          loading="lazy"
          className="absolute inset-0 size-full object-cover"
          style={position ? { objectPosition: position } : undefined}
        />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#000,transparent_45%),linear-gradient(to_top,rgb(0_0_0/0.8),transparent_60%)]" />
        <p className="titre absolute bottom-12 left-12 m-0 text-[clamp(56px,6.4vw,112px)] leading-[0.92] text-white xl:bottom-14 xl:left-16">
          {TEXTES.fr.accueil.titre.map((mot) => (
            <span key={mot} className="block">
              {mot}
            </span>
          ))}
        </p>
      </div>
    </div>
  )
}

export function Titre({ children, grand = true }: { children: ReactNode; grand?: boolean }) {
  return (
    <h1
      className={`titre m-0 ${grand ? 'text-[34px] leading-[1.05]' : 'text-[28px] leading-[1.1]'}`}
    >
      {children}
    </h1>
  )
}

/* La carte d'un message : une icône, un titre, un texte. */
export function Panneau({
  icone,
  titre,
  children,
  role,
}: {
  icone: 'courrier' | 'horloge'
  titre: string
  children: ReactNode
  role?: 'status' | 'alert'
}) {
  return (
    <div role={role} className="flex flex-col gap-4 rounded-coin border border-bordure bg-surface px-5 py-6">
      <svg
        width="32"
        height="32"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#fff"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {icone === 'courrier' ? (
          <>
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="m3.5 6.5 8.5 6.5 8.5-6.5" />
          </>
        ) : (
          <>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </>
        )}
      </svg>
      <Titre grand={false}>{titre}</Titre>
      {children}
    </div>
  )
}

export const classeBoutonPlein =
  'flex min-h-[54px] w-full cursor-pointer items-center justify-center rounded-coin bg-rouge text-[17px] font-semibold text-white transition-colors hover:bg-rouge-survol disabled:cursor-wait disabled:opacity-70'
