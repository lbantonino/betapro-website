import type { ReactNode } from 'react'

/* Une section d'un écran de page : son titre (le nom de la section sur le site),
   un bouton éventuel à côté, le contenu, puis une aide en gris. */
export function SectionAdmin({ titre, aide, droite, children }: { titre: string; aide?: string; droite?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <div className="mb-1 flex items-center justify-between gap-3">
        <h2 className="titre m-0 text-xl tracking-[0.04em]">{titre}</h2>
        {droite}
      </div>
      {children}
      {aide && <p className="m-0 text-sm leading-[1.45] text-[#969696]">{aide}</p>}
    </section>
  )
}
