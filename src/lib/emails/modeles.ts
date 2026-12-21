import { COORDONNEES_PAR_DEFAUT, ENTREPRISE } from '@/content/entreprise'
import { metierParId } from '@/content/metiers'
import { TEXTES } from '@/content/textes'
import type { Demande, TravauxId } from '@/lib/demandes/types'
import { LOCALE, type Langue } from '@/lib/i18n'
import { libelleJour } from '@/lib/rappel/jours'
import { FUSEAU } from '@/lib/temps'
import type { Message } from './envoi'

/* Chaque valeur venue du client passe par echapperHtml avant d'entrer
   dans le HTML d'un e-mail. Les sujets et les versions texte restent du
   texte brut. */
export function echapperHtml(s: string): string {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

export function lienWhatsAppVers(e164: string, texte: string): string {
  return `https://wa.me/${e164.replace(/\D/g, '')}?text=${encodeURIComponent(texte)}`
}

export function messageWhatsAppClient(d: Demande): string {
  return d.langue === 'nl'
    ? `Goeiedag ${d.nom}, hier BetaPro, naar aanleiding van uw aanvraag op onze website.`
    : `Bonjour ${d.nom}, ici BetaPro, suite à votre demande sur notre site.`
}

function nomTravaux(t: TravauxId, langue: Langue): string {
  return t === 'autre' ? TEXTES[langue].travauxAutre : metierParId(t).nom[langue]
}

function dateHeure(iso: string): string {
  return new Intl.DateTimeFormat(LOCALE.fr, {
    timeZone: FUSEAU,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}

/* ---- La mise en page commune : une colonne, fond blanc, boutons rouges. */

export function gabarit(langue: Langue, corps: string): string {
  return `<!doctype html>
<html lang="${LOCALE[langue]}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;background:#f2f2f2;font-family:Arial,Helvetica,sans-serif;color:#1a1a1a">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f2f2"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff">
<tr><td style="background:#000000;padding:18px 24px;color:#ffffff;font-size:20px;font-weight:bold;letter-spacing:0.06em">BETAPRO</td></tr>
<tr><td style="padding:24px;font-size:16px;line-height:1.5">${corps}</td></tr>
<tr><td style="padding:16px 24px;border-top:1px solid #e5e5e5;font-size:12px;color:#6b6b6b">${ENTREPRISE.nom}, ${ENTREPRISE.bce}, ${COORDONNEES_PAR_DEFAUT.commune}</td></tr>
</table></td></tr></table></body></html>`
}

export function bouton(href: string, libelle: string): string {
  return `<a href="${echapperHtml(href)}" style="display:inline-block;background:#A23333;color:#ffffff;text-decoration:none;font-weight:bold;padding:14px 22px;margin:0 8px 8px 0">${echapperHtml(libelle)}</a>`
}

export function paragraphe(texte: string): string {
  return `<p style="margin:0 0 16px">${echapperHtml(texte).replaceAll('\n', '<br>')}</p>`
}

/** Une ligne « libellé : valeur » ; la valeur peut être du HTML déjà sûr. */
type Ligne = [libelle: string, valeur: string, html?: string]

function tableau(lignes: Ligne[]): string {
  const rangées = lignes
    .map(
      ([libelle, valeur, html]) =>
        `<tr><td style="padding:6px 12px 6px 0;color:#6b6b6b;vertical-align:top;white-space:nowrap">${echapperHtml(libelle)}</td><td style="padding:6px 0">${html ?? echapperHtml(valeur).replaceAll('\n', '<br>')}</td></tr>`,
    )
    .join('')
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 20px;font-size:15px">${rangées}</table>`
}

function texteLignes(lignes: Ligne[]): string {
  return lignes.map(([libelle, valeur]) => `${libelle} : ${valeur}`).join('\n')
}

/* ---- L'e-mail à Salvatore, toujours en français. */

export function emailNouvelleDemande(d: Demande, a: string, liensPhotos: string[]): Message {
  const langueSite = d.langue === 'nl' ? 'néerlandais' : 'français'
  const commun: Ligne[] = [
    ['Nom', d.nom],
    ['Téléphone', d.telephone],
  ]
  let titre: string
  let sujet: string
  let lignes: Ligne[]

  if (d.type === 'rappel') {
    titre = 'Nouvelle demande de rappel'
    sujet = `Rappel demandé : ${d.nom}, ${libelleJour(d.jour, 'fr', false)} (${TEXTES.fr.moments[d.moment]})`
    lignes = [
      ...commun,
      ['Jour', libelleJour(d.jour, 'fr')],
      ['Moment', TEXTES.fr.optionsMoments[d.moment]],
      ...(d.travaux ? ([['Travaux', nomTravaux(d.travaux, 'fr')]] as Ligne[]) : []),
      ...(d.message ? ([['Message', d.message]] as Ligne[]) : []),
      ...(d.email ? ([['E-mail', d.email]] as Ligne[]) : []),
    ]
  } else {
    titre = 'Nouvelle demande de devis'
    sujet = `Demande de devis : ${d.nom}, ${d.commune}`
    const photos = liensPhotos
      .map((url, i) => `<a href="${echapperHtml(url)}" style="color:#A23333">Photo ${i + 1}</a>`)
      .join(' &nbsp; ')
    lignes = [
      ...commun,
      ['E-mail', d.email],
      ['Commune', d.commune],
      ['Travaux', d.travaux.map((t) => nomTravaux(t, 'fr')).join(', ')],
      ['Description', d.description],
      ...(liensPhotos.length ? ([['Photos', liensPhotos.join('\n'), photos]] as Ligne[]) : []),
    ]
  }
  lignes.push(['Langue du site', langueSite], ['Reçue le', dateHeure(d.recueLe)])

  const whatsapp = lienWhatsAppVers(d.telephone, messageWhatsAppClient(d))
  const html = gabarit(
    'fr',
    `<h1 style="margin:0 0 20px;font-size:22px">${titre}</h1>${tableau(lignes)}${bouton(`tel:${d.telephone}`, 'Appeler')}${bouton(whatsapp, 'WhatsApp')}`,
  )
  const texte = `${titre}\n\n${texteLignes(lignes)}\n\nAppeler : tel:${d.telephone}\nWhatsApp : ${whatsapp}`
  return { a, sujet, html, texte, ...(d.email ? { repondreA: d.email } : {}) }
}

/* ---- L'accusé de réception au client, dans sa langue. */

export function emailConfirmationClient(d: Demande): Message | null {
  if (!d.email) return null
  const nl = d.langue === 'nl'
  const sujet =
    d.type === 'rappel'
      ? nl
        ? 'Uw terugbelverzoek bij BetaPro'
        : 'Votre demande de rappel chez BetaPro'
      : nl
        ? 'Uw offerteaanvraag bij BetaPro'
        : 'Votre demande de devis chez BetaPro'

  const salutation = nl ? `Beste ${d.nom},` : `Bonjour ${d.nom},`
  let message: string
  if (d.type === 'rappel') {
    const jour = libelleJour(d.jour, d.langue, false)
    const moment = TEXTES[d.langue].moments[d.moment]
    message = nl
      ? `BetaPro heeft uw aanvraag goed ontvangen. Wij bellen u terug op ${jour}, ${moment}, of bevestigen u het exacte uur.`
      : `BetaPro a bien reçu votre demande. Nous vous rappelons ${jour}, ${moment}, ou vous confirmons l'heure exacte.`
  } else {
    message = nl
      ? 'BetaPro heeft uw offerteaanvraag goed ontvangen. Wij nemen contact met u op om ze te bespreken en, indien nodig, een bezoek te plannen.'
      : 'BetaPro a bien reçu votre demande de devis. Nous vous contactons pour en parler et, si besoin, organiser une visite.'
  }
  const fin = nl ? 'Tot binnenkort,\nHet team van BetaPro' : "À bientôt,\nL'équipe BetaPro"
  const mention = nl
    ? 'U ontvangt deze e-mail omdat u een aanvraag deed op de website van BetaPro.'
    : 'Vous recevez cet e-mail parce que vous avez fait une demande sur le site de BetaPro.'

  const html = gabarit(
    d.langue,
    `${paragraphe(salutation)}${paragraphe(message)}${paragraphe(fin)}<p style="margin:24px 0 0;font-size:13px;color:#6b6b6b">${echapperHtml(mention)}</p>`,
  )
  const texte = `${salutation}\n\n${message}\n\n${fin}\n\n${mention}`
  return { a: d.email, sujet, html, texte }
}

/* ---- Le bilan mensuel à Antonino : il garde le compte Brevo actif et
   prouve que le site tourne. */

export function emailSurveillance(
  a: string,
  stats: {
    mois: string
    demandes: number
    rappels: number
    devis: number
    effacees: number
    photosOrphelines?: number
    emailsEnAttente?: number
    photosEffacees?: number
  },
): Message {
  const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`
  const [annee, mois] = stats.mois.split('-').map(Number)
  const nomMois = new Intl.DateTimeFormat(LOCALE.fr, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(annee, mois - 1, 15)),
  )
  const sujet = `BetaPro : site en ligne, ${pluriel(stats.demandes, 'demande')} ce mois-ci`
  const lignes = [
    `Mois : ${nomMois}`,
    `${pluriel(stats.demandes, 'demande')} : ${pluriel(stats.rappels, 'rappel')}, ${stats.devis} devis.`,
    `${pluriel(stats.effacees, 'demande')} de plus de 12 mois ${stats.effacees > 1 ? 'effacées' : 'effacée'}.`,
  ]
  if (stats.photosOrphelines) {
    const n = stats.photosOrphelines
    lignes.push(`Photos effacées de ${n} devis jamais ${n > 1 ? 'envoyés' : 'envoyé'}.`)
  }
  if (stats.photosEffacees) {
    const n = stats.photosEffacees
    lignes.push(`${n} photo${n > 1 ? 's' : ''} de l'admin ${n > 1 ? 'effacées' : 'effacée'} (corbeille et anciennes photos de plus de 30 jours).`)
  }
  if (stats.emailsEnAttente) {
    lignes.push(
      `À vérifier : ${pluriel(stats.emailsEnAttente, 'demande')} dont l'e-mail à Salvatore n'est pas parti (Brevo, EMAIL_SALVATORE).`,
    )
  }
  const texte = lignes.join('\n')
  const html = gabarit('fr', lignes.map(paragraphe).join(''))
  return { a, sujet, html, texte }
}
