import { describe, expect, it } from 'vitest'
import { espaceAdmin } from './espace'

describe('espaceAdmin', () => {
  it("travaille dans l'espace d'essai par défaut", () => {
    expect(espaceAdmin({})).toEqual({
      nom: 'essai',
      dossierRealisations: 'essai/betapro/realisations',
      dossierSite: 'essai/betapro/site',
      etiquetteRealisation: 'essai-realisation',
      magasin: 'admin-essai',
    })
  })

  it('ouvre la production avec la valeur exacte', () => {
    expect(espaceAdmin({ ESPACE_ADMIN: 'production' })).toEqual({
      nom: 'production',
      dossierRealisations: 'betapro/realisations',
      dossierSite: 'betapro/site',
      etiquetteRealisation: 'realisation',
      magasin: 'admin',
    })
  })

  it('reste en essai si la valeur n’est pas exacte', () => {
    expect(espaceAdmin({ ESPACE_ADMIN: 'Production ' }).nom).toBe('essai')
  })
})
