/* Le verre liquide de la barre du haut : près des bords, la photo derrière
   est tirée vers l'intérieur, comme à travers une lentille. La carte dit,
   pour chaque point, de combien et dans quel sens décaler l'image : le
   rouge pour l'horizontale, le vert pour la verticale, 128 pour « ne pas
   bouger ». Le décalage est fort au bord et s'éteint à « bord » pixels de
   lui, en suivant l'arrondi des coins. */
export function carteDeplacement(largeur: number, hauteur: number, rayon: number, bord: number) {
  const carte = new Uint8ClampedArray(largeur * hauteur * 4)
  for (let y = 0; y < hauteur; y++) {
    for (let x = 0; x < largeur; x++) {
      const [distance, nx, ny] = distanceAuBord(x + 0.5, y + 0.5, largeur, hauteur, rayon)
      const force = distance < bord ? (1 - Math.max(distance, 0) / bord) ** 2 : 0
      const i = (y * largeur + x) * 4
      carte[i] = 128 + force * 127 * nx
      carte[i + 1] = 128 + force * 127 * ny
      carte[i + 2] = 128
      carte[i + 3] = 255
    }
  }
  return carte
}

/* La distance du centre d'un pixel au bord du rectangle arrondi, et la
   direction qui rentre vers l'intérieur. */
function distanceAuBord(x: number, y: number, largeur: number, hauteur: number, rayon: number) {
  const cx = Math.min(Math.max(x, rayon), largeur - rayon)
  const cy = Math.min(Math.max(y, rayon), hauteur - rayon)
  const dx = x - cx
  const dy = y - cy
  const versCentre = Math.hypot(dx, dy)
  if (versCentre > 0) return [rayon - versCentre, -dx / versCentre, -dy / versCentre]
  const [gauche, droite, haut, bas] = [x, largeur - x, y, hauteur - y]
  const proche = Math.min(gauche, droite, haut, bas)
  if (proche === gauche) return [proche, 1, 0]
  if (proche === droite) return [proche, -1, 0]
  if (proche === haut) return [proche, 0, 1]
  return [proche, 0, -1]
}

export type NavigateurAvecMarques = { userAgentData?: { brands?: { brand: string; version?: string }[] } }

/* La déformation passe par un filtre SVG dans backdrop-filter, que seuls
   les navigateurs Chromium savent faire (Chrome, Edge, Android). Safari,
   l'iPhone et Firefox gardent le verre dépoli simple. */
export function verreLiquidePossible(navigateur: NavigateurAvecMarques | undefined) {
  return navigateur?.userAgentData?.brands?.some((m) => m.brand === 'Chromium') ?? false
}
