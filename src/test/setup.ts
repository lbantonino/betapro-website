import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'

/* Dans jsdom, un faux Turnstile qui donne son jeton tout de suite, comme
   la clé de test de Cloudflare. Un test peut le remplacer avec vi.spyOn. */
if (typeof window !== 'undefined') {
  window.turnstile = {
    render(el) {
      const champ = document.createElement('input')
      champ.type = 'hidden'
      champ.name = 'cf-turnstile-response'
      champ.value = 'jeton-de-test'
      el.appendChild(champ)
      return 'widget-de-test'
    },
    reset: () => undefined,
    remove: () => undefined,
  }
}

/* Les tests de composants tournent dans jsdom : on démonte après chacun. */
afterEach(async () => {
  if (typeof document === 'undefined') return
  const { cleanup } = await import('@testing-library/react')
  cleanup()
})
