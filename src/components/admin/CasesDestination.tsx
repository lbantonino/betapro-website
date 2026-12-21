import { metierParId, type MetierId } from '@/content/metiers'
import { MINIMUM_CHANTIERS, MINIMUM_GALERIE } from '@/lib/photos/selection'

export const MESSAGE_DESTINATION = 'Cochez au moins un endroit où montrer la photo.'

const classeCase =
  'flex min-h-11 cursor-pointer items-center gap-3 text-base text-white has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-white'

/* Les deux endroits où une réalisation est montrée : la page Réalisations et
   la page de son service. `id` rend les champs uniques quand l'écran en
   montre plusieurs (une carte par photo). */
export function CasesDestination({
  id,
  metier,
  surRealisations,
  surService,
  onChange,
  erreur,
}: {
  id: string
  metier: MetierId
  surRealisations: boolean
  surService: boolean
  onChange: (champs: { surRealisations?: boolean; surService?: boolean }) => void
  erreur?: string
}) {
  const nom = metierParId(metier).nom.fr
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-1 border-0 p-0" aria-describedby={erreur ? `${id}-erreur` : undefined}>
      <legend className="mb-1 p-0 text-[15px] font-medium text-white">Où montrer la photo</legend>
      <label htmlFor={`${id}-realisations`} className={classeCase}>
        <input
          id={`${id}-realisations`}
          type="checkbox"
          checked={surRealisations}
          onChange={(e) => onChange({ surRealisations: e.target.checked })}
          className="size-5 flex-none cursor-pointer accent-rouge"
        />
        Page Réalisations
      </label>
      <label htmlFor={`${id}-service`} className={classeCase}>
        <input
          id={`${id}-service`}
          type="checkbox"
          checked={surService}
          onChange={(e) => onChange({ surService: e.target.checked })}
          className="size-5 flex-none cursor-pointer accent-rouge"
        />
        {`Page du service « ${nom} »`}
      </label>
      <p className="m-0 text-sm leading-[1.45] text-[#969696]">La galerie apparaît dès {MINIMUM_GALERIE} photos.</p>
      <p className="m-0 text-sm leading-[1.45] text-[#969696]">
        La section « Nos réalisations en {nom} » apparaît dès {MINIMUM_CHANTIERS} photos.
      </p>
      {erreur && (
        <span id={`${id}-erreur`} role="alert" className="text-sm text-[#f2a0a0]">
          {erreur}
        </span>
      )}
    </fieldset>
  )
}
