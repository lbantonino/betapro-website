/* Le « point important » d'une photo : l'endroit à garder visible quand le
   navigateur la recadre. Il s'écrit comme la propriété CSS object-position,
   « x% y% », avec x et y entre 0 et 100. */

export const POINT_PAR_DEFAUT = '50% 50%'

const borne = (v: number) => Math.max(0, Math.min(100, Math.round(v)))

/* Le point touché (x, y en pixels de la page) dans la zone de la photo. */
export function pointDepuisClic(r: { left: number; top: number; width: number; height: number }, x: number, y: number): string {
  // Une zone sans taille (pas encore affichée) ne permet pas de calculer.
  if (!(r.width > 0) || !(r.height > 0)) return POINT_PAR_DEFAUT
  return `${borne(((x - r.left) / r.width) * 100)}% ${borne(((y - r.top) / r.height) * 100)}%`
}

export function lirePoint(position: string): { x: number; y: number } {
  const m = /^(\d{1,3})% (\d{1,3})%$/.exec(position)
  return m ? { x: borne(Number(m[1])), y: borne(Number(m[2])) } : { x: 50, y: 50 }
}

/* Déplace le point par pas (flèches du clavier), sans sortir de la photo. */
export function deplacerPoint(position: string, dx: number, dy: number): string {
  const { x, y } = lirePoint(position)
  return `${borne(x + dx)}% ${borne(y + dy)}%`
}
