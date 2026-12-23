import { afterEach, describe, expect, it, vi } from 'vitest'
import { adresseAdminDeConstruction, urlAdmin, urlSite } from './site'

describe('urlSite', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('prend SITE_URL avant URL, sans barre finale', () => {
    vi.stubEnv('SITE_URL', 'https://betapro.be/')
    vi.stubEnv('URL', 'https://betapro-website.netlify.app')
    expect(urlSite()).toBe('https://betapro.be')
  })
})

describe('urlAdmin', () => {
  afterEach(() => vi.unstubAllEnvs())

  it("prend l'adresse figée à la construction, sans barre finale", () => {
    vi.stubEnv('URL_ADMIN', 'https://deploy-preview-12--betapro-website.netlify.app/')
    vi.stubEnv('SITE_URL', 'https://betapro.be')
    expect(urlAdmin()).toBe('https://deploy-preview-12--betapro-website.netlify.app')
  })

  it("retombe sur l'adresse du site quand rien n'a été figé (local, parcours)", () => {
    vi.stubEnv('URL_ADMIN', '')
    vi.stubEnv('SITE_URL', 'http://localhost:3100')
    expect(urlAdmin()).toBe('http://localhost:3100')
  })
})

describe('adresseAdminDeConstruction', () => {
  it('en production : SITE_URL, sinon URL', () => {
    expect(adresseAdminDeConstruction({ CONTEXT: 'production', SITE_URL: 'https://betapro.be', URL: 'https://x.netlify.app' })).toBe(
      'https://betapro.be',
    )
    expect(adresseAdminDeConstruction({ CONTEXT: 'production', URL: 'https://x.netlify.app' })).toBe('https://x.netlify.app')
  })

  it("sur un aperçu ou une branche : l'adresse de ce déploiement, jamais la production", () => {
    const env = {
      SITE_URL: 'https://betapro.be',
      URL: 'https://x.netlify.app',
      DEPLOY_PRIME_URL: 'https://deploy-preview-12--x.netlify.app',
    }
    expect(adresseAdminDeConstruction({ ...env, CONTEXT: 'deploy-preview' })).toBe('https://deploy-preview-12--x.netlify.app')
    expect(adresseAdminDeConstruction({ ...env, CONTEXT: 'branch-deploy' })).toBe('https://deploy-preview-12--x.netlify.app')
  })

  it('hors Netlify : une chaîne vide', () => {
    expect(adresseAdminDeConstruction({ SITE_URL: 'https://betapro.be', URL: 'https://x.netlify.app' })).toBe('')
    expect(adresseAdminDeConstruction({ CONTEXT: 'deploy-preview' })).toBe('')
  })
})
