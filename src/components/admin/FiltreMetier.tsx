'use client'

import { useRouter } from 'next/navigation'
import { METIERS, type MetierId } from '@/content/metiers'

/* Le filtre vit dans l'adresse (?metier=…) : on peut revenir sur la même
   liste, et les flèches gardent le filtre. Sans JavaScript, le bouton
   « Filtrer » envoie le même formulaire. */
export function FiltreMetier({ filtre }: { filtre: MetierId | null }) {
  const router = useRouter()
  return (
    <form method="get" action="/admin/realisations" className="flex flex-col gap-1.5">
      <label htmlFor="filtre" className="text-[15px] font-medium text-white">
        Métier
      </label>
      <select
        id="filtre"
        name="metier"
        value={filtre ?? ''}
        onChange={(e) => router.push(e.target.value ? `/admin/realisations?metier=${e.target.value}` : '/admin/realisations')}
        className={`min-h-[50px] w-full cursor-pointer appearance-none rounded-coin border border-bordure-champ bg-[#0e0d0d] bg-[url("data:image/svg+xml,%3Csvg_xmlns='http://www.w3.org/2000/svg'_width='14'_height='14'_viewBox='0_0_14_14'_fill='none'_stroke='%23ffffff'_stroke-width='1.8'_stroke-linecap='round'_stroke-linejoin='round'%3E%3Cpath_d='M3_5.25_7_9.25l4-4'/%3E%3C/svg%3E")] bg-[position:right_16px_center] bg-no-repeat pr-11 pl-3.5 text-base text-white focus:border-white focus:outline-none`}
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
