import { bouton, gabarit, paragraphe } from '@/lib/emails/modeles'
import type { Message } from '@/lib/emails/envoi'
import { LOCALE } from '@/lib/i18n'
import { FUSEAU } from '@/lib/temps'

/* Les trois e-mails de l'admin, toujours en français. Les valeurs venues de
   l'extérieur (prénom, adresse, appareil, liens) sont échappées avant d'entrer dans le
   HTML ; les sujets et les versions texte restent du texte brut.
   L'alerte porte l'adresse e-mail dès le sujet : elle se lit dans la
   notification du téléphone, sans ouvrir le message.
   Les sujets portent l'heure : sans elle, Gmail et Outlook regroupent les
   e-mails d'un même sujet et masquent le contenu répété, bouton compris. */

function heure(d: Date): string {
  return new Intl.DateTimeFormat(LOCALE.fr, { timeZone: FUSEAU, hour: '2-digit', minute: '2-digit' }).format(d)
}

export function emailLienConnexion(a: string, prenom: string, lien: string, quand: Date): Message {
  const salutation = `Bonjour ${prenom},`
  const message = 'Voici votre lien pour ouvrir l’admin BetaPro. Il est valable 15 minutes et ne sert qu’une fois.'
  const prudence = 'Si vous n’avez rien demandé, ignorez ce message : personne ne peut se connecter sans ce lien.'
  const html = gabarit(
    'fr',
    `${paragraphe(salutation)}${paragraphe(message)}<p style="margin:0 0 20px">${bouton(lien, 'Ouvrir l’admin')}</p>${paragraphe(prudence)}`,
  )
  const texte = `${salutation}\n\n${message}\n\n${lien}\n\n${prudence}`
  return { a, sujet: `Votre lien de connexion à l’admin BetaPro (${heure(quand)})`, html, texte }
}

export function emailAlerteConnexion(
  a: string,
  d: { prenom: string; adresse: string; quand: Date; appareil: string; lienCouper: string },
): Message {
  const quand = new Intl.DateTimeFormat(LOCALE.fr, {
    timeZone: FUSEAU,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d.quand)
  const intro = `${d.prenom} vient de se connecter à l’admin BetaPro.`
  const details = `Adresse e-mail : ${d.adresse}\nQuand : ${quand}\nAppareil : ${d.appareil}`
  const couper =
    'Si ce n’est pas normal, ce lien déconnecte tous les appareils et bloque les liens de connexion. Il est valable 7 jours.'
  const html = gabarit(
    'fr',
    `${paragraphe(intro)}${paragraphe(details)}${paragraphe(couper)}<p style="margin:0">${bouton(d.lienCouper, 'Déconnecter tous les appareils')}</p>`,
  )
  const texte = `${intro}\n\n${details}\n\n${couper}\n${d.lienCouper}`
  return { a, sujet: `Connexion à l’admin BetaPro : ${d.adresse} (${heure(d.quand)})`, html, texte }
}

export function emailAlerteQuota(a: string, d: { utilises: number; limite: number }): Message {
  const pourcent = Math.floor((d.utilises / d.limite) * 100)
  const nombre = new Intl.NumberFormat(LOCALE.fr)
  const message = `Le quota de traduction DeepL est utilisé à ${pourcent} % (${nombre.format(d.utilises)} caractères sur ${nombre.format(d.limite)}).`
  const suite = 'Quand il sera épuisé, l’admin demandera d’écrire aussi les textes en néerlandais.'
  const html = gabarit('fr', `${paragraphe(message)}${paragraphe(suite)}`)
  return { a, sujet: `Quota DeepL de BetaPro à ${pourcent} %`, html, texte: `${message}\n\n${suite}` }
}
