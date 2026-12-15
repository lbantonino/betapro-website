import type { ReactNode } from 'react'

export type AttributsChamp = {
  id: string
  'aria-invalid'?: true
  'aria-describedby'?: string
}

type Props = {
  id: string
  libelle: string
  /** Le message d'erreur, déjà traduit. */
  erreur?: string
  aide?: string
  className?: string
  children: (attributs: AttributsChamp) => ReactNode
}

/* Un champ de formulaire : libellé au-dessus, aide et erreur en dessous,
   reliées au champ pour les lecteurs d'écran. */
export function Champ({ id, libelle, erreur, aide, className, children }: Props) {
  const idAide = aide ? `${id}-aide` : undefined
  const idErreur = erreur ? `${id}-erreur` : undefined
  const decrit = [idAide, idErreur].filter(Boolean).join(' ') || undefined
  return (
    <div className={`flex flex-col gap-2 ${className ?? ''}`}>
      <label htmlFor={id} className="text-[15px] font-medium text-white">
        {libelle}
      </label>
      {children({ id, 'aria-invalid': erreur ? true : undefined, 'aria-describedby': decrit })}
      {aide && (
        <p id={idAide} className="m-0 text-sm text-texte-2">
          {aide}
        </p>
      )}
      {erreur && (
        <p id={idErreur} className="m-0 text-sm text-[#f2a0a0]">
          {erreur}
        </p>
      )}
    </div>
  )
}
