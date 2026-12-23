import { traduireVersNl, type DependancesTraduction } from './traduction'


/* Quand le français change et que le néerlandais n'a pas été touché dans la
   même modification, on le retraduit ; sinon on garde ce qui a été saisi. */
export function decisionNl(a: {
  frAvant: string
  frApres: string
  nlAvant: string
  nlSaisi: string
}): 'retraduire' | 'garder' {
  const frChange = a.frApres !== a.frAvant
  const nlTouche = a.nlSaisi !== a.nlAvant
  return frChange && !nlTouche ? 'retraduire' : 'garder'
}

/* Le néerlandais à enregistrer après une modification, pour tout texte qui a un
   français et un néerlandais (texte de photo, horaires…) : retraduit si le français
   a changé sans le néerlandais, gardé (et plus « à vérifier ») s'il a été corrigé à la
   main, gardé « à vérifier » si la traduction est épuisée ; un néerlandais qui
   resterait vide est refusé. Une panne donne le français recopié, « à vérifier ». */
export async function nlApresModification(
  a: { frAvant: string; nlAvant: string; aVerifierAvant: boolean; frApres: string; nlSaisi: string },
  traduction: DependancesTraduction,
): Promise<{ nl: string; aVerifier: boolean } | 'nl_manquant'> {
  const decision = decisionNl({ frAvant: a.frAvant, frApres: a.frApres, nlAvant: a.nlAvant, nlSaisi: a.nlSaisi })
  let nl = a.nlSaisi
  let aVerifier = a.aVerifierAvant
  // Un néerlandais corrigé à la main n'a plus besoin d'être vérifié.
  if (decision === 'garder' && nl !== a.nlAvant) aVerifier = false

  // Néerlandais vide, ou français changé sans que le néerlandais l'ait été : on traduit.
  if (decision === 'retraduire' || !nl) {
    const r = await traduireVersNl([a.frApres], traduction)
    if (r.etat === 'epuise') {
      // Un champ vide ne peut pas rester vide ; un néerlandais périmé est gardé, à vérifier.
      if (!nl) return 'nl_manquant'
      aVerifier = true
    } else {
      nl = r.textes[0]
      aVerifier = r.aVerifier
    }
  }
  return { nl, aVerifier }
}
