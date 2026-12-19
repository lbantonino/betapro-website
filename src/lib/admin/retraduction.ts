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
