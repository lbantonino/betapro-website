import { afterEach, describe, expect, it, vi } from 'vitest'
import { espaceAdmin } from './espace'

describe('espaceAdmin', () => {
  it("travaille dans l'espace d'essai par défaut", () => {
    expect(espaceAdmin({})).toEqual({
      nom: 'essai',
      dossierRealisations: 'essai/betapro/realisations',
      dossierSite: 'essai/betapro/site',
      etiquetteRealisation: 'essai-realisation',
      magasin: 'admin-essai',
      magasinDemandes: 'demandes-essai',
      magasinLimites: 'limites-essai',
    })
  })

  it('ouvre la production avec la valeur exacte', () => {
    expect(espaceAdmin({ ESPACE_ADMIN: 'production' })).toEqual({
      nom: 'production',
      dossierRealisations: 'betapro/realisations',
      dossierSite: 'betapro/site',
      etiquetteRealisation: 'realisation',
      magasin: 'admin',
      magasinDemandes: 'demandes',
      magasinLimites: 'limites',
    })
  })

  it('reste en essai si la valeur n’est pas exacte', () => {
    expect(espaceAdmin({ ESPACE_ADMIN: 'Production ' }).nom).toBe('essai')
  })

  describe('sans argument (valeur figée à la construction)', () => {
    afterEach(() => vi.unstubAllEnvs())

    it('lit process.env.ESPACE_ADMIN', () => {
      vi.stubEnv('ESPACE_ADMIN', 'production')
      expect(espaceAdmin().nom).toBe('production')
    })

    it('reste en essai si la variable est vide', () => {
      vi.stubEnv('ESPACE_ADMIN', '')
      expect(espaceAdmin().nom).toBe('essai')
    })
  })
})
