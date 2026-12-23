import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

/* Un composant « use client » part dans le navigateur avec tout ce qu'il importe,
   et tout ce que ces modules importent à leur tour. Atteindre une VALEUR d'un
   module serveur (Cloudinary, DeepL, e-mails…), même par un détour, casse la
   construction (« Can't resolve 'fs' ») ou gonfle le code envoyé. On suit donc
   les importations de proche en proche. Les types sont effacés à la
   compilation : ils restent permis. Un fichier « use server » est une
   frontière : le navigateur n'en reçoit que des références d'actions. */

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
  'lib/coordonnees/lire',
  'lib/coordonnees/enregistrer',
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

const directive = (nom: string) => new RegExp(`^\\s*(?:\\/\\*[\\s\\S]*?\\*\\/\\s*|\\/\\/.*\\n\\s*)*['"]use ${nom}['"]`)
const estClient = (code: string) => directive('client').test(code)
const estServeurAction = (code: string) => directive('server').test(code)

/** Les noms d'une liaison « { a, type B } » sont-ils tous des types ? */
function seulementDesTypes(liaison: string): boolean {
  const accolades = /^(?:[\w$]+\s*,\s*)?\{([\s\S]*)\}$/.exec(liaison.trim())
  if (!accolades || /^[\w$]+\s*,/.test(liaison.trim())) return false
  const noms = accolades[1].split(',').map((x) => x.trim()).filter(Boolean)
  return noms.length > 0 && noms.every((n) => n.startsWith('type '))
}

/** Les importations de valeurs (sans « type » devant, ni seulement des « type X »),
    réexportations « export … from » et importations sans liaison comprises. */
export function importsDeValeurs(code: string): { source: string }[] {
  const trouves: { source: string }[] = []
  const importations = /import\s+(type\s+)?([^'";]*?)\s*from\s*['"]([^'"]+)['"]/g
  for (const m of code.matchAll(importations)) {
    if (m[1] || seulementDesTypes(m[2])) continue
    trouves.push({ source: m[3] })
  }
  const reexportations = /export\s+(type\s+)?(\*(?:\s+as\s+[\w$]+)?|\{[^}]*\})\s*from\s*['"]([^'"]+)['"]/g
  for (const m of code.matchAll(reexportations)) {
    if (m[1] || seulementDesTypes(m[2])) continue
    trouves.push({ source: m[3] })
  }
  for (const m of code.matchAll(/^\s*import\s*['"]([^'"]+)['"]/gm)) trouves.push({ source: m[1] })
  return trouves
}

/** Le module visé, sans extension et relatif à src/ ; null pour un paquet. */
function cibleDe(fichier: string, source: string): string | null {
  if (source.startsWith('@/')) return source.slice(2)
  if (source.startsWith('.')) return relative(SRC, join(fichier, '..', source))
  return null
}

/** Le fichier réel d'un module de src/, ou null (CSS, image, module absent). */
function fichierDe(cible: string): string | null {
  const base = join(SRC, cible)
  for (const candidat of [`${base}.ts`, `${base}.tsx`, join(base, 'index.ts'), join(base, 'index.tsx')]) {
    if (existsSync(candidat) && statSync(candidat).isFile()) return candidat
  }
  return null
}

/** Les modules serveur atteints depuis un fichier, avec le chemin qui y mène. */
export function fautesDepuis(depart: string): string[] {
  const fautes: string[] = []
  const vus = new Set<string>([depart])
  const file: { fichier: string; chemin: string[] }[] = [{ fichier: depart, chemin: [relative(SRC, depart)] }]
  while (file.length > 0) {
    const { fichier, chemin } = file.shift()!
    for (const { source } of importsDeValeurs(readFileSync(fichier, 'utf8'))) {
      const cible = cibleDe(fichier, source)
      if (!cible) continue
      if (MODULES_SERVEUR.includes(cible)) {
        fautes.push(`${[...chemin, cible].join(' → ')}`)
        continue
      }
      const suivant = fichierDe(cible)
      if (!suivant || vus.has(suivant)) continue
      vus.add(suivant)
      if (estServeurAction(readFileSync(suivant, 'utf8'))) continue
      file.push({ fichier: suivant, chemin: [...chemin, relative(SRC, suivant)] })
    }
  }
  return fautes
}

describe('frontière navigateur / serveur', () => {
  const clients = fichiers(SRC).filter((f) => estClient(readFileSync(f, 'utf8')))

  it('trouve les composants « use client »', () => {
    expect(clients.length).toBeGreaterThan(10)
  })

  it("n'atteint aucune valeur d'un module serveur depuis un composant « use client », même par un détour", () => {
    expect(clients.flatMap(fautesDepuis)).toEqual([])
  })

  it('distingue types et valeurs', () => {
    expect(importsDeValeurs("import type { A } from '@/x'")).toEqual([])
    expect(importsDeValeurs("import { type A, type B } from '@/x'")).toEqual([])
    expect(importsDeValeurs("import { a, type B } from '@/x'")).toHaveLength(1)
    expect(importsDeValeurs("import { a } from '@/x'")).toHaveLength(1)
    expect(importsDeValeurs("import D, { type B } from '@/x'")).toHaveLength(1)
  })

  it('suit les réexportations et les importations sans liaison', () => {
    expect(importsDeValeurs("export { a } from './x'")).toEqual([{ source: './x' }])
    expect(importsDeValeurs("export * from './x'")).toEqual([{ source: './x' }])
    expect(importsDeValeurs("export type { A } from './x'")).toEqual([])
    expect(importsDeValeurs("import './x'")).toEqual([{ source: './x' }])
  })
})
