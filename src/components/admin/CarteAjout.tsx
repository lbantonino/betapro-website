import { METIERS, type MetierId } from '@/content/metiers'
import { CasesDestination } from './CasesDestination'

export type SaisiePhoto = {
  id: number
  fichier: File
  apercu: string
  titre: string
  legende: string
  metier: MetierId
  surRealisations: boolean
  surService: boolean
  titreNl: string
  legendeNl: string
}

export type ErreursPhoto = {
  titre?: string
  legende?: string
  titreNl?: string
  legendeNl?: string
  destination?: string
  /** Un message qui concerne toute la photo (trop lourde, refus technique). */
  photo?: string
}

const classeChamp =
  'min-h-[50px] w-full rounded-coin border border-bordure-champ bg-[#0e0d0d] px-3.5 text-base text-white placeholder:text-[#7d7676] focus:border-white focus:outline-none aria-invalid:border-[#f2a0a0]'
const classeLabel = 'text-[15px] font-medium text-white'
const classeFacultatif = 'font-normal text-[#969696]'

function Erreur({ id, children, className = '' }: { id: string; children?: string; className?: string }) {
  if (!children) return null
  return (
    <span id={id} role="alert" className={`text-sm text-[#f2a0a0] ${className}`}>
      {children}
    </span>
  )
}

/* Une photo choisie, avec ses champs : titre, légende, métier, et le
   néerlandais quand la traduction automatique n'est plus disponible. */
export function CarteAjout({
  p,
  numero,
  total,
  quota,
  erreurs,
  modifier,
  retirer,
}: {
  p: SaisiePhoto
  numero: number
  total: number
  quota: boolean
  erreurs: ErreursPhoto
  modifier: (champs: Partial<Omit<SaisiePhoto, 'id' | 'fichier' | 'apercu'>>) => void
  retirer: () => void
}) {
  return (
    <article className="flex flex-col gap-3.5 rounded-coin border border-bordure bg-surface px-3 pt-3 pb-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-7 lg:gap-y-5 lg:p-5 xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)_minmax(0,5fr)]">
      <div className="relative lg:row-span-2 xl:row-span-1">
        {/* eslint-disable-next-line @next/next/no-img-element -- aperçu local (blob:), pas une image du site */}
        <img src={p.apercu} alt={`Aperçu de la photo ${numero}`} className="block aspect-[4/3] w-full rounded-[4px] object-cover" />
        <button
          type="button"
          onClick={retirer}
          aria-label="Retirer cette photo"
          className="absolute top-2 right-2 flex size-11 cursor-pointer items-center justify-center rounded-coin border-0 bg-black/70 text-white"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
        <span className="absolute bottom-2 left-2 rounded-[3px] bg-black/70 px-2 py-1 text-[13px] text-white">
          Photo {numero} sur {total}
        </span>
      </div>

      <div className="flex flex-col gap-3.5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`titre-${p.id}`} className={classeLabel}>
            Titre
          </label>
          <input
            id={`titre-${p.id}`}
            type="text"
            value={p.titre}
            onChange={(e) => modifier({ titre: e.target.value })}
            aria-invalid={!!erreurs.titre}
            aria-describedby={erreurs.titre ? `titre-${p.id}-erreur` : undefined}
            placeholder="Ex. : Salle de bain rénovée à Dilbeek"
            className={classeChamp}
          />
          <Erreur id={`titre-${p.id}-erreur`}>{erreurs.titre}</Erreur>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={`legende-${p.id}`} className={classeLabel}>
            Légende <span className={classeFacultatif}>(facultative)</span>
          </label>
          <textarea
            id={`legende-${p.id}`}
            value={p.legende}
            onChange={(e) => modifier({ legende: e.target.value })}
            aria-invalid={!!erreurs.legende}
            aria-describedby={erreurs.legende ? `legende-${p.id}-erreur` : undefined}
            placeholder="Ce qui a été fait, en une ou deux phrases"
            className={`${classeChamp} min-h-[76px] resize-y py-3 leading-[1.4]`}
          />
          <Erreur id={`legende-${p.id}-erreur`}>{erreurs.legende}</Erreur>
        </div>

        {quota && (
          <div className="flex flex-col gap-3.5 border-t border-bordure pt-3.5">
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`titre-nl-${p.id}`} className={classeLabel}>
                Titre en néerlandais
              </label>
              <input
                id={`titre-nl-${p.id}`}
                type="text"
                value={p.titreNl}
                onChange={(e) => modifier({ titreNl: e.target.value })}
                aria-invalid={!!erreurs.titreNl}
                aria-describedby={erreurs.titreNl ? `titre-nl-${p.id}-erreur` : undefined}
                placeholder="Ex. : Gerenoveerde badkamer in Dilbeek"
                className={classeChamp}
              />
              <Erreur id={`titre-nl-${p.id}-erreur`}>{erreurs.titreNl}</Erreur>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`legende-nl-${p.id}`} className={classeLabel}>
                Légende en néerlandais{' '}
                {!p.legende.trim() && <span className={classeFacultatif}>(facultative)</span>}
              </label>
              <textarea
                id={`legende-nl-${p.id}`}
                value={p.legendeNl}
                onChange={(e) => modifier({ legendeNl: e.target.value })}
                aria-invalid={!!erreurs.legendeNl}
                aria-describedby={erreurs.legendeNl ? `legende-nl-${p.id}-erreur` : undefined}
                className={`${classeChamp} min-h-[76px] resize-y py-3 leading-[1.4]`}
              />
              <Erreur id={`legende-nl-${p.id}-erreur`}>{erreurs.legendeNl}</Erreur>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3.5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`metier-${p.id}`} className={classeLabel}>
            Métier
          </label>
          <select
            id={`metier-${p.id}`}
            value={p.metier}
            onChange={(e) => modifier({ metier: e.target.value as MetierId })}
            className={`${classeChamp} fleche`}
          >
            {METIERS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nom.fr}
              </option>
            ))}
          </select>
        </div>

        <CasesDestination
          id={`destination-${p.id}`}
          metier={p.metier}
          surRealisations={p.surRealisations}
          surService={p.surService}
          onChange={modifier}
          erreur={erreurs.destination}
        />
      </div>

      <Erreur id={`photo-${p.id}-erreur`} className="lg:col-span-full">{erreurs.photo}</Erreur>
    </article>
  )
}
