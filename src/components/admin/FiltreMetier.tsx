'use client'

import { useRouter } from 'next/navigation'
import { METIERS, type MetierId } from '@/content/metiers'

/* Le filtre vit dans l'adresse (?metier=…) : on peut revenir sur la même
   liste, et les flèches gardent le filtre. Sans JavaScript, le bouton
   « Filtrer » envoie le même formulaire. */
export function FiltreMetier({ filtre, chemin }: { filtre: MetierId | null; chemin: string }) {
  const router = useRouter()
  return (
    <form method="get" action={chemin} className="flex flex-col gap-1.5">
      <label htmlFor="filtre" className="text-[15px] font-medium text-white">
        Métier
      </label>
      <select
        id="filtre"
        name="metier"
        value={filtre ?? ''}
        onChange={(e) => router.push(e.target.value ? `${chemin}?metier=${e.target.value}` : chemin)}
        className={`min-h-[50px] w-full fleche rounded-coin border border-bordure-champ bg-[#0e0d0d] pl-3.5 text-base text-white focus:border-white focus:outline-none`}
      >
        <option value="">Tous les métiers</option>
        {METIERS.map((m) => (
          <option key={m.id} value={m.id}>
            {m.nom.fr}
          </option>
        ))}
      </select>
      <noscript>
        <button type="submit" className="min-h-11 cursor-pointer rounded-coin border border-bordure-champ bg-transparent text-base text-white">
          Filtrer
        </button>
      </noscript>
    </form>
  )
}
