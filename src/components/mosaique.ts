/* La taille d'une photo dans la galerie : combien de colonnes et de lignes
   elle prend, sur la grille de 4 colonnes (tablette et ordinateur) et sur
   celle de 2 colonnes (téléphone). */
export type Case = { colonnes: 1 | 2 | 4; lignes: 1 | 2; colonnesTelephone: 1 | 2 }

const GRANDE: Case = { colonnes: 2, lignes: 2, colonnesTelephone: 2 }
const PETITE: Case = { colonnes: 1, lignes: 1, colonnesTelephone: 1 }
const LARGE: Case = { colonnes: 2, lignes: 1, colonnesTelephone: 2 }
/* Large sur ordinateur, petite sur téléphone : deux d'entre elles y tiennent
   côte à côte. */
const LARGE_PETITE: Case = { colonnes: 2, lignes: 1, colonnesTelephone: 1 }
const PANORAMA: Case = { colonnes: 4, lignes: 2, colonnesTelephone: 2 }

/* Un bloc de cinq : une grande photo et quatre petites. La grande est à
   gauche, comme sur l'accueil, puis à droite, puis au milieu. */
const CINQ: Case[][] = [
  [GRANDE, PETITE, PETITE, PETITE, PETITE],
  [PETITE, PETITE, GRANDE, PETITE, PETITE],
  [PETITE, GRANDE, PETITE, PETITE, PETITE],
]

/* Les blocs plus courts, pour la fin de la galerie ou un métier qui a peu de
   photos : la grande à gauche, ou à droite, à l'opposé du bloc précédent. */
const COURTS: Record<number, [Case[], Case[]]> = {
  2: [
    [GRANDE, GRANDE],
    [GRANDE, GRANDE],
  ],
  3: [
    [GRANDE, LARGE_PETITE, LARGE_PETITE],
    [LARGE_PETITE, GRANDE, LARGE_PETITE],
  ],
  4: [
    [GRANDE, LARGE, PETITE, PETITE],
    [LARGE, GRANDE, PETITE, PETITE],
  ],
}

/** La case de chaque photo, dans l'ordre. Chaque bloc fait deux lignes et les
    remplit : jamais de trou, quel que soit le nombre de photos. */
export function casesMosaique(nombre: number): Case[] {
  if (nombre <= 0) return []
  if (nombre === 1) return [PANORAMA]
  /* Une photo seule à la fin : les six dernières font deux blocs de trois. */
  const seule = nombre % 5 === 1
  const cinqs = Math.floor(nombre / 5) - (seule ? 1 : 0)
  const reste = nombre - cinqs * 5
  const blocs = Array.from({ length: cinqs }, (_, i) => CINQ[i % CINQ.length])
  const cote = cinqs % 2
  if (seule) blocs.push(COURTS[3][cote], COURTS[3][1 - cote])
  else if (reste > 0) blocs.push(COURTS[reste][cote])
  return blocs.flat()
}
