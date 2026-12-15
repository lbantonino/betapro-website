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

function chargerScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve()
  chargement ??= new Promise<void>((ok, echec) => {
    const script = document.createElement('script')
    script.src = SCRIPT
    script.async = true
    script.onload = () => ok()
    script.onerror = () => {
      chargement = null
      echec(new Error('Turnstile ne se charge pas'))
    }
    document.head.appendChild(script)
  })
  return chargement
}

type Props = {
  langue: Langue
  /** Change après chaque envoi : un jeton Turnstile ne sert qu'une fois. */
  reinitialiser?: unknown
}

/* L'anti-spam de Cloudflare, invisible tant qu'il n'a pas besoin du
   visiteur. Placé dans un formulaire, il y ajoute le champ caché
   « cf-turnstile-response ». Le script n'est chargé que sur les pages
   qui ont un formulaire. */
export function Turnstile({ langue, reinitialiser }: Props) {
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
          'response-field-name': 'cf-turnstile-response',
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

  return <div ref={conteneur} className="col-span-full empty:hidden" />
}
