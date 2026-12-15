import type { Langue } from '@/lib/i18n'

/* Les données de l'entreprise. Les valeurs entre crochets sont encore
   inconnues : elles s'affichent telles quelles, et les liens qui en
   dépendent (appel, WhatsApp, itinéraire) restent désactivés. */
export const ENTREPRISE = {
  nom: 'Betapro SRL',
  marque: 'BetaPro',
  bce: 'BE0734.976.621',
  codePostal: '1700',
  commune: 'Dilbeek',
  telephoneAffiche: '[TÉLÉPHONE]',
  telephoneE164: null as string | null,
  whatsappE164: null as string | null,
  email: '[E-MAIL]',
  adresse: '[ADRESSE]',
  annees: '[ANNÉES]',
  horaires: { fr: '[HORAIRES]', nl: '[HORAIRES]' } as Record<Langue, string>,
}

function connue(valeur: string): boolean {
  return !valeur.includes('[')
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
  const destination = `${ENTREPRISE.adresse}, ${ENTREPRISE.codePostal} ${ENTREPRISE.commune}, Belgique`
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`
}
