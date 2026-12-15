/* Un numéro saisi à la belge (« 0470/12.34.56 », « +32 (0)470 12 34 56 »,
   « 0032 470… ») devient un numéro international E.164 : +32470123456.
   Une saisie impossible donne null, jamais une exception. */
export function normaliserTelephone(saisie: string): string | null {
  let n = saisie.trim().replace(/\(0\)/g, '').replace(/[\s/.\-()]/g, '')
  if (n.startsWith('00')) n = `+${n.slice(2)}`
  else if (/^0\d{8,9}$/.test(n)) n = `+32${n.slice(1)}`
  if (n.startsWith('+320')) n = `+32${n.slice(4)}`
  return /^\+\d{8,15}$/.test(n) ? n : null
}
