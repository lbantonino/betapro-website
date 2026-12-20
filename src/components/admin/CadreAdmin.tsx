import type { ReactNode } from 'react'

/* Le cadre des écrans de connexion : le logo et « Admin » en haut, le
   contenu au milieu, « Accès réservé à BetaPro » en bas. Comme la maquette,
   pensé d'abord pour le téléphone. */
export function CadreAdmin({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col px-6">
      <div className="flex flex-col items-center gap-3.5 pt-[72px]">
        {/* eslint-disable-next-line @next/next/no-img-element -- logo statique */}
        <img src="/logo/monogramme.webp" alt="" width={43} height={64} className="h-16 w-auto" />
        {/* eslint-disable-next-line @next/next/no-img-element -- logo statique */}
        <img src="/logo/nom.webp" alt="BetaPro" width={168} height={25} className="h-auto w-[168px]" />
        <p className="m-0 font-titre text-[13px] font-medium tracking-[0.32em] text-texte-2 uppercase">Admin</p>
      </div>

      <div className="mt-14 flex flex-col gap-5">{children}</div>

      <p className="mt-auto flex items-center justify-center gap-2 pt-8 pb-7 text-[13px] text-texte-2">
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
