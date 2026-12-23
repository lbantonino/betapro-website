import type { Langue } from '@/lib/i18n'
import { formaterTelephone } from '@/lib/telephone'

/* Les données de l'entreprise. Une valeur vide ou entre crochets est
   encore inconnue : le site la cache, comme le lien qui en dépend
   (l'itinéraire sans la rue, par exemple). Ce qui ne change pas vit ici ;
   les coordonnées, que le client peut modifier, sont lues à part
   (src/lib/coordonnees) et valent COORDONNEES_PAR_DEFAUT tant qu'il n'a rien
   changé. */
export const ENTREPRISE = {
  nom: 'Betapro SRL',
  marque: 'BetaPro',
  bce: 'BE0734.976.621',
  /** L'année où Salvatore a commencé. */
  depuis: '2019',
}

export type Coordonnees = {
  telephoneE164: string | null
  whatsappE164: string | null
  email: string
  /** La rue et le numéro du siège. */
  adresse: string
  codePostal: string
  commune: string
  horaires: Record<Langue, string>
}

export const COORDONNEES_PAR_DEFAUT: Coordonnees = {
  telephoneE164: '+32477492422',
  whatsappE164: '+32477492422',
  email: 'betaprosrl@hotmail.com',
  adresse: 'Molenstraat 23',
  codePostal: '1700',
  commune: 'Dilbeek',
  horaires: { fr: 'Du lundi au vendredi, 07:00 à 16:30', nl: 'Maandag tot vrijdag, 07:00 tot 16:30' },
}

export function connue(valeur: string): boolean {
  return valeur.trim() !== '' && !valeur.includes('[')
}

/** Le numéro à la belge (« +32 477 49 24 22 »), vide sans numéro. */
export function telephoneAffiche(c: Coordonnees): string {
  return c.telephoneE164 ? formaterTelephone(c.telephoneE164) : ''
}

/** « rue, 1700 Dilbeek », ou « 1700 Dilbeek » tant que la rue manque. */
export function adressePostale(c: Coordonnees): string {
  const commune = `${c.codePostal} ${c.commune}`
  return connue(c.adresse) ? `${c.adresse}, ${commune}` : commune
}

export function lienTelephone(c: Coordonnees): string | null {
  return c.telephoneE164 ? `tel:${c.telephoneE164}` : null
}

export function lienEmail(c: Coordonnees): string | null {
  return connue(c.email) ? `mailto:${c.email}` : null
}

export function lienWhatsApp(c: Coordonnees, texte?: string): string | null {
  if (!c.whatsappE164) return null
  const base = `https://wa.me/${c.whatsappE164.replace(/\D/g, '')}`
  return texte ? `${base}?text=${encodeURIComponent(texte)}` : base
}

export function lienItineraire(c: Coordonnees): string | null {
  if (!connue(c.adresse)) return null
  const destination = `${adressePostale(c)}, Belgique`
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`
}
