'use client'

import { useEffect, useRef } from 'react'
import type { Langue } from '@/lib/i18n'

type ApiTurnstile = {
  render(el: HTMLElement, options: Record<string, unknown>): string
  reset(id?: string): void
  remove(id: string): void
}

declare global {
  interface Window {
    turnstile?: ApiTurnstile
  }
}

const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
/* La clé de site de test de Cloudflare, qui valide toujours. */
const CLE_TEST = '1x00000000000000000000AA'

let chargement: Promise<void> | null = null
let scriptEnEchec = false
/* Le temps laissé à Turnstile pour donner son jeton avant d'envoyer quand
   même : sans jeton, le serveur refuse avec un message et le téléphone. */
const DELAI_JETON = 8000

function chargerScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve()
  chargement ??= new Promise<void>((ok, echec) => {
    const script = document.createElement('script')
    script.src = SCRIPT
    script.async = true
    script.onload = () => {
      scriptEnEchec = false
      ok()
    }
    script.onerror = () => {
      chargement = null
      scriptEnEchec = true
      echec(new Error('Turnstile ne se charge pas'))
    }
    document.head.appendChild(script)
  })
  return chargement
}

export const CHAMP_JETON = 'cf-turnstile-response'

const champJeton = (formulaire: HTMLFormElement) =>
  formulaire.querySelector<HTMLInputElement>(`input[name="${CHAMP_JETON}"]`)

/** Attend que Turnstile ait mis son jeton dans le formulaire (remplissage
 *  automatique rapide, script lent), au plus DELAI_JETON. Rend ce jeton, ou
 *  une chaîne vide. */
export async function attendreJeton(formulaire: HTMLFormElement, delaiMs = DELAI_JETON): Promise<string> {
  const fin = Date.now() + delaiMs
  while (Date.now() < fin && !scriptEnEchec) {
    const jeton = champJeton(formulaire)?.value
    if (jeton) return jeton
    await new Promise((ok) => setTimeout(ok, 100))
  }
  return ''
}

/** Un jeton ne sert qu'une fois : celui qui vient de partir ne doit pas être
 *  repris avant que « servis » n'en ait fait venir un autre. */
export function oublierJeton(formulaire: HTMLFormElement): void {
  const champ = champJeton(formulaire)
  if (champ) champ.value = ''
}

type Props = {
  langue: Langue
  /** Change après chaque refus du serveur : le jeton a été consommé. Une
   *  erreur de champ, elle, arrive avant Turnstile et laisse le jeton valable. */
  reinitialiser?: unknown
  /** Le nombre de jetons donnés avant l'envoi lui-même (photos d'un devis) :
   *  chacun en demande un nouveau. */
  servis?: number
}

/* L'anti-spam de Cloudflare, invisible tant qu'il n'a pas besoin du
   visiteur. Placé dans un formulaire, il y ajoute le champ caché
   « cf-turnstile-response ». Le script n'est chargé que sur les pages
   qui ont un formulaire. */
export function Turnstile({ langue, reinitialiser, servis = 0 }: Props) {
  const conteneur = useRef<HTMLDivElement>(null)
  const widget = useRef<string | null>(null)

  useEffect(() => {
    let actif = true
    chargerScript()
      .then(() => {
        if (!actif || !conteneur.current || !window.turnstile) return
        widget.current = window.turnstile.render(conteneur.current, {
          sitekey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || CLE_TEST,
          appearance: 'interaction-only',
          language: langue,
          'response-field-name': CHAMP_JETON,
        })
      })
      .catch(() => undefined)
    return () => {
      actif = false
      if (widget.current) window.turnstile?.remove(widget.current)
      widget.current = null
    }
  }, [langue])

  useEffect(() => {
    if (reinitialiser && widget.current) window.turnstile?.reset(widget.current)
  }, [reinitialiser])

  useEffect(() => {
    if (servis > 0 && widget.current) window.turnstile?.reset(widget.current)
  }, [servis])

  return <div ref={conteneur} className="col-span-full empty:hidden" />
}
