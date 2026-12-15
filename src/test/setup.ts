import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'

/* Les tests de composants tournent dans jsdom : on démonte après chacun. */
afterEach(async () => {
  if (typeof document === 'undefined') return
  const { cleanup } = await import('@testing-library/react')
  cleanup()
})
