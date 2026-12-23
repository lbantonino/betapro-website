import { surNetlify } from '@/lib/stockage'

export type Message = { a: string; sujet: string; html: string; texte: string; repondreA?: string }

export interface Expediteur {
  envoyer(m: Message): Promise<void>
}

type Fetcher = (url: string, init?: RequestInit) => Promise<Response>

/* L'envoi par l'API transactionnelle de Brevo (offre gratuite). */
export function expediteurBrevo(
  cle: string,
  de: { email: string; nom: string },
  fetcher: Fetcher = fetch,
): Expediteur {
  return {
    async envoyer(m) {
      const reponse = await fetcher('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': cle, 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({
          sender: { email: de.email, name: de.nom },
          to: [{ email: m.a }],
          subject: m.sujet,
          htmlContent: m.html,
          textContent: m.texte,
          ...(m.repondreA ? { replyTo: { email: m.repondreA } } : {}),
        }),
      })
      if (!reponse.ok) {
        throw new Error(`Brevo a refusé l'e-mail (${reponse.status}) : ${await reponse.text()}`)
      }
    },
  }
}

/* Sans clé Brevo (développement), l'e-mail s'affiche dans la console. */
export function expediteurConsole(): Expediteur {
  return {
    async envoyer(m) {
      console.info(`[e-mail] à ${m.a} : ${m.sujet}\n${m.texte}`)
    },
  }
}

/* En ligne, sans clé Brevo : l'envoi échoue. Le message ne passe pas pour
   envoyé, et un lien de connexion ne finit jamais dans les journaux. */
function expediteurSansCle(): Expediteur {
  return {
    async envoyer() {
      throw new Error("BREVO_API_KEY manque : l'e-mail n'est pas parti.")
    },
  }
}

export function expediteurParDefaut(): Expediteur {
  const cle = process.env.BREVO_API_KEY
  if (!cle) return surNetlify() ? expediteurSansCle() : expediteurConsole()
  return expediteurBrevo(cle, { email: process.env.EMAIL_EXPEDITEUR ?? '', nom: 'BetaPro' })
}
