type Fetcher = (url: string, init?: RequestInit) => Promise<Response>

/* La vérification côté serveur du jeton Cloudflare Turnstile. Une clé
   absente, une erreur réseau ou une réponse illisible vaut un refus. */
export async function verifierTurnstile(
  jeton: string,
  ip: string | null,
  secret: string,
  fetcher: Fetcher = fetch,
): Promise<boolean> {
  if (!jeton || !secret) return false
  try {
    const reponse = await fetcher('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ secret, response: jeton, ...(ip ? { remoteip: ip } : {}) }),
    })
    const corps = (await reponse.json()) as { success?: unknown }
    return corps.success === true
  } catch {
    return false
  }
}
