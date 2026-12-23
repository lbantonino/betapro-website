/* Décrit l'appareil en quelques mots pour l'e-mail d'alerte. Les motifs sont
   testés dans l'ordre : Edge et Samsung Internet se disent aussi « Chrome »,
   et Chrome se dit aussi « Safari », donc le plus précis passe en premier. */
const NAVIGATEURS: [RegExp, string][] = [
  [/Edg(e|A|iOS)?\//, 'Edge'],
  [/SamsungBrowser\//, 'Samsung Internet'],
  [/Firefox\/|FxiOS\//, 'Firefox'],
  [/Chrome\/|CriOS\//, 'Chrome'],
  [/Safari\//, 'Safari'],
]

const SYSTEMES: [RegExp, string][] = [
  [/iPhone/, 'iPhone'],
  [/iPad/, 'iPad'],
  [/Android/, 'Android'],
  [/Windows/, 'Windows'],
  [/Macintosh|Mac OS X/, 'Mac'],
  [/Linux|X11/, 'Linux'],
]

export function decrireAppareil(userAgent: string | null): string {
  if (!userAgent) return 'Appareil inconnu'
  const navigateur = NAVIGATEURS.find(([motif]) => motif.test(userAgent))?.[1]
  const systeme = SYSTEMES.find(([motif]) => motif.test(userAgent))?.[1]
  return `${navigateur ?? 'Navigateur inconnu'} sur ${systeme ?? 'appareil inconnu'}`
}
