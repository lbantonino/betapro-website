import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

/* Un composant « use client » part dans le navigateur avec tout ce qu'il importe.
   Importer une VALEUR d'un module serveur (Cloudinary, DeepL, e-mails…) casse la
   construction (« Can't resolve 'fs' ») ou gonfle le code envoyé. Les types sont
   effacés à la compilation : ils restent permis. */

const SRC = join(process.cwd(), 'src')

// Modules qui touchent au serveur, sans extension, relatifs à src/.
const MODULES_SERVEUR = [
  'lib/admin/realisations',
  'lib/admin/traduction',
  'lib/admin/dependances',
  'lib/admin/serveur',
  'lib/admin/acces',
  'lib/admin/signature',
  'lib/admin/emails',
  'lib/photosSite/choix',
  'lib/photosSite/lire',
  'lib/photos/cloudinary',
  'lib/photos/chercher',
  'lib/photos/lister',
  'lib/photos/devis',
  'lib/stockage',
  'lib/requete',
  'lib/entretien',
]

function fichiers(dossier: string): string[] {
  return readdirSync(dossier, { withFileTypes: true }).flatMap((e) => {
    const chemin = join(dossier, e.name)
    if (e.isDirectory()) return fichiers(chemin)
    return /\.tsx?$/.test(e.name) && !/\.test\.tsx?$/.test(e.name) ? [chemin] : []
  })
}

const estClient = (code: string) => /^\s*(?:\/\*[\s\S]*?\*\/\s*|\/\/.*\n\s*)*['"]use client['"]/.test(code)

/** Les importations de valeurs (sans « type » devant, ni seulement des « type X »). */
export function importsDeValeurs(code: string): { source: string }[] {
  const trouves: { source: string }[] = []
  const re = /import\s+(type\s+)?([^'";]*?)\s*from\s*['"]([^'"]+)['"]/g
  for (const m of code.matchAll(re)) {
    if (m[1]) continue
    const liaison = m[2].trim()
    const accolades = /^(?:[\w$]+\s*,\s*)?\{([\s\S]*)\}$/.exec(liaison)
    if (accolades) {
      const noms = accolades[1].split(',').map((x) => x.trim()).filter(Boolean)
      if (noms.length > 0 && noms.every((n) => n.startsWith('type '))) continue
    }
    trouves.push({ source: m[3] })
  }
  return trouves
}

function cibleDe(fichier: string, source: string): string | null {
  if (source.startsWith('@/')) return source.slice(2)
  if (source.startsWith('.')) return relative(SRC, join(fichier, '..', source))
  return null
}

describe('frontière navigateur / serveur', () => {
  const clients = fichiers(SRC).filter((f) => estClient(readFileSync(f, 'utf8')))

  it('trouve les composants « use client »', () => {
    expect(clients.length).toBeGreaterThan(10)
  })

  it("n'importe aucune valeur d'un module serveur depuis un composant « use client »", () => {
    const fautes: string[] = []
    for (const f of clients) {
      for (const { source } of importsDeValeurs(readFileSync(f, 'utf8'))) {
        const cible = cibleDe(f, source)
        if (cible && MODULES_SERVEUR.includes(cible)) fautes.push(`${relative(SRC, f)} importe « ${source} »`)
      }
    }
    expect(fautes).toEqual([])
  })

  it('distingue types et valeurs', () => {
    expect(importsDeValeurs("import type { A } from '@/x'")).toEqual([])
    expect(importsDeValeurs("import { type A, type B } from '@/x'")).toEqual([])
    expect(importsDeValeurs("import { a, type B } from '@/x'")).toHaveLength(1)
    expect(importsDeValeurs("import { a } from '@/x'")).toHaveLength(1)
  })
})
