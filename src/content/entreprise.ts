import type { Langue } from '@/lib/i18n'

/* Les données de l'entreprise. Une valeur vide ou entre crochets est
   encore inconnue : le site la cache, comme le lien qui en dépend
   (l'itinéraire sans la rue, par exemple). */
export const ENTREPRISE = {
  nom: 'Betapro SRL',
  marque: 'BetaPro',
  bce: 'BE0734.976.621',
  codePostal: '1700',
  commune: 'Dilbeek',
  telephoneAffiche: '+32 477 49 24 22',
  telephoneE164: '+32477492422' as string | null,
  whatsappE164: '+32477492422' as string | null,
  email: 'betaprosrl@hotmail.com',
  /** La rue et le numéro du siège, pas encore donnés. */
  adresse: '',
  /** L'année où Salvatore a commencé. */
  depuis: '2019',
  horaires: { fr: 'Du lundi au vendredi, 07:00 à 16:30', nl: 'Maandag tot vrijdag, 07:00 tot 16:30' } as Record<Langue, string>,
}

export function connue(valeur: string): boolean {
  return valeur.trim() !== '' && !valeur.includes('[')
}

/** « rue, 1700 Dilbeek », ou « 1700 Dilbeek » tant que la rue manque. */
export function adressePostale(): string {
  const commune = `${ENTREPRISE.codePostal} ${ENTREPRISE.commune}`
  return connue(ENTREPRISE.adresse) ? `${ENTREPRISE.adresse}, ${commune}` : commune
}

export function lienTelephone(): string | null {
  return ENTREPRISE.telephoneE164 ? `tel:${ENTREPRISE.telephoneE164}` : null
}

export function lienEmail(): string | null {
  return connue(ENTREPRISE.email) ? `mailto:${ENTREPRISE.email}` : null
}

export function lienWhatsApp(texte?: string): string | null {
  if (!ENTREPRISE.whatsappE164) return null
  const base = `https://wa.me/${ENTREPRISE.whatsappE164.replace(/\D/g, '')}`
  return texte ? `${base}?text=${encodeURIComponent(texte)}` : base
}

export function lienItineraire(): string | null {
  if (!connue(ENTREPRISE.adresse)) return null
  const destination = `${adressePostale()}, Belgique`
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`
}
