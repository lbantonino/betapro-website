import type { ReactNode } from 'react'

/* Une section d'un écran de page : son titre (le nom de la section sur le site),
   un bouton éventuel à côté, ses outils (un filtre), le contenu, puis une aide
   en gris. Sur un grand écran, tout sauf le contenu passe dans une colonne à
   gauche, qui reste visible pendant que les photos défilent.
   grille : les photos en trois colonnes, sur ordinateur. */
export function SectionAdmin({
  titre,
  aide,
  droite,
  outils,
  grille = false,
  children,
}: {
  titre: string
  aide?: string
  droite?: ReactNode
  outils?: ReactNode
  grille?: boolean
  children: ReactNode
}) {
  return (
    <section className="flex flex-col gap-2 lg:gap-4 large:grid large:grid-cols-[224px_minmax(0,1fr)] large:gap-x-12">
      <div className="contents large:sticky large:top-11 large:flex large:flex-col large:gap-4 large:self-start">
        <div className="mb-1 flex items-center justify-between gap-3 lg:mb-0 large:flex-col large:items-start large:gap-4">
          <h2 className="titre m-0 text-xl tracking-[0.04em] lg:text-2xl lg:leading-[1.15]">{titre}</h2>
          {droite}
        </div>
        {outils && <div className="lg:max-w-[340px] large:max-w-none">{outils}</div>}
        {aide && <p className="order-2 m-0 text-sm leading-[1.45] text-[#969696]">{aide}</p>}
      </div>
      <div className={`order-1 flex flex-col gap-2 ${grille ? 'lg:grid lg:grid-cols-3 lg:gap-4' : ''}`}>{children}</div>
    </section>
  )
}
