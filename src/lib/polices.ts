import { Barlow, Barlow_Condensed } from 'next/font/google'

/* Polices auto-hébergées par Next au moment du build : aucune requête
   vers Google depuis le navigateur du visiteur. */
export const barlowCondensed = Barlow_Condensed({
  subsets: ['latin', 'latin-ext'],
  weight: ['600', '700'],
  display: 'swap',
  variable: '--font-barlow-condensed',
})

export const barlow = Barlow({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600'],
  display: 'swap',
  variable: '--font-barlow',
})

export const classesPolices = `${barlowCondensed.variable} ${barlow.variable}`
