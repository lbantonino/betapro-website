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

/* Un numéro belge seulement, fixe ou mobile : « +32 » suivi de 8 ou 9 chiffres,
   le premier non nul. Rend le numéro E.164, ou null. Le formulaire de l'admin
   s'en sert pour prévenir tout de suite ; le serveur reste l'autorité. */
export function telephoneBelge(saisie: string): string | null {
  const n = normaliserTelephone(saisie)
  return n !== null && /^\+32[1-9]\d{7,8}$/.test(n) ? n : null
}

/* Un numéro E.164 belge s'affiche à la belge : mobile « +32 477 49 24 22 »,
   fixe à 8 chiffres (2, 3, 4 ou 9) « +32 2 123 45 67 », autre fixe
   « +32 10 12 34 56 ». Un numéro qui n'est pas belge reste tel quel. */
export function formaterTelephone(e164: string): string {
  const m = /^\+32([1-9]\d{7,8})$/.exec(e164)
  if (!m) return e164
  const n = m[1]
  if (n.length === 9) return n[0] === '4' ? `+32 ${n.slice(0, 3)} ${n.slice(3, 5)} ${n.slice(5, 7)} ${n.slice(7)}` : e164
  if ('2349'.includes(n[0])) return `+32 ${n[0]} ${n.slice(1, 4)} ${n.slice(4, 6)} ${n.slice(6)}`
  return `+32 ${n.slice(0, 2)} ${n.slice(2, 4)} ${n.slice(4, 6)} ${n.slice(6)}`
}
