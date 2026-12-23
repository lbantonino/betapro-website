import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join, relative, sep } from 'node:path'
import { getStore } from '@netlify/blobs'

/* Un petit magasin de valeurs JSON rangées par clé (« demandes/<id> »).
   En ligne : Netlify Blobs. En local : un fichier JSON par clé dans .data/.
   Dans les tests : la mémoire. */
export interface StockageJson {
  lire<T>(cle: string): Promise<T | null>
  ecrire(cle: string, valeur: unknown): Promise<void>
  /** N'écrit que si la clé n'existe pas. Vrai pour le seul appel qui l'a écrite,
      même si plusieurs arrivent au même instant. */
  ecrireSiAbsent(cle: string, valeur: unknown): Promise<boolean>
  lister(prefixe: string): Promise<string[]>
  supprimer(cle: string): Promise<void>
}

export function stockageMemoire(): StockageJson {
  const valeurs = new Map<string, string>()
  return {
    async lire<T>(cle: string) {
      const v = valeurs.get(cle)
      return v === undefined ? null : (JSON.parse(v) as T)
    },
    async ecrire(cle, valeur) {
      valeurs.set(cle, JSON.stringify(valeur))
    },
    async ecrireSiAbsent(cle, valeur) {
      if (valeurs.has(cle)) return false
      valeurs.set(cle, JSON.stringify(valeur))
      return true
    },
    async lister(prefixe) {
      return [...valeurs.keys()].filter((c) => c.startsWith(prefixe)).sort()
    },
    async supprimer(cle) {
      valeurs.delete(cle)
    },
  }
}

export function stockageFichiers(dossier: string): StockageJson {
  const fichier = (cle: string) => {
    const morceaux = cle.split('/')
    if (morceaux.some((m) => !/^[\w.-]+$/.test(m) || m === '.' || m === '..')) {
      throw new Error(`Clé de stockage invalide : ${cle}`)
    }
    return `${join(dossier, ...morceaux)}.json`
  }

  async function tousLesFichiers(chemin: string): Promise<string[]> {
    /* Seul un dossier encore jamais créé veut dire « rien » : toute autre
       erreur remonte, pour que l'entretien ne croie pas la base vide. */
    const entrees = await readdir(chemin, { withFileTypes: true }).catch((e: NodeJS.ErrnoException) => {
      if (e.code === 'ENOENT') return []
      throw e
    })
    const listes = await Promise.all(
      entrees.map((e) => (e.isDirectory() ? tousLesFichiers(join(chemin, e.name)) : [join(chemin, e.name)])),
    )
    return listes.flat()
  }

  return {
    async lire<T>(cle: string) {
      try {
        return JSON.parse(await readFile(fichier(cle), 'utf8')) as T
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null
        throw e
      }
    },
    async ecrire(cle, valeur) {
      const f = fichier(cle)
      await mkdir(dirname(f), { recursive: true })
      await writeFile(f, JSON.stringify(valeur))
    },
    async ecrireSiAbsent(cle, valeur) {
      const f = fichier(cle)
      await mkdir(dirname(f), { recursive: true })
      try {
        /* « wx » : le système refuse d'ouvrir un fichier qui existe déjà. */
        await writeFile(f, JSON.stringify(valeur), { flag: 'wx' })
        return true
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code === 'EEXIST') return false
        throw e
      }
    },
    async lister(prefixe) {
      const fichiers = await tousLesFichiers(dossier)
      return fichiers
        .filter((f) => f.endsWith('.json'))
        .map((f) => relative(dossier, f).slice(0, -'.json'.length).split(sep).join('/'))
        .filter((c) => c.startsWith(prefixe))
        .sort()
    },
    async supprimer(cle) {
      await rm(fichier(cle), { force: true })
    },
  }
}

/* Next garde une copie de chaque réponse lue par fetch. @netlify/blobs, lui,
   attend que la réponse d'une clé absente soit jetée : la copie l'en empêche
   et la lecture ne finit jamais. Passer un signal désactive cette copie, c'est
   la méthode prévue par Next. */
const fetchSansCopie: typeof fetch = (url, options) =>
  fetch(url, { ...options, signal: new AbortController().signal })

export function stockageBlobs(nom: string): StockageJson {
  const magasin = getStore({ name: nom, consistency: 'strong', fetch: fetchSansCopie })
  return {
    async lire<T>(cle: string) {
      return ((await magasin.get(cle, { type: 'json' })) as T | null) ?? null
    },
    async ecrire(cle, valeur) {
      await magasin.setJSON(cle, valeur)
    },
    async ecrireSiAbsent(cle, valeur) {
      const { modified } = await magasin.setJSON(cle, valeur, { onlyIfNew: true })
      return modified
    },
    async lister(prefixe) {
      const { blobs } = await magasin.list({ prefix: prefixe })
      return blobs.map((b) => b.key).sort()
    },
    async supprimer(cle) {
      await magasin.delete(cle)
    },
  }
}

/* @netlify/blobs lit d'abord globalThis.netlifyBlobsContext : Netlify peut
   ne transmettre le contexte que par là, sans variable d'environnement. */
export function surNetlify(
  env: Record<string, string | undefined> = process.env,
  global: { netlifyBlobsContext?: unknown } = globalThis as { netlifyBlobsContext?: unknown },
): boolean {
  return Boolean(global.netlifyBlobsContext || env.NETLIFY_BLOBS_CONTEXT || env.NETLIFY || env.SITE_ID)
}

export type Magasin = 'demandes' | 'limites' | 'admin'

export function stockageParDefaut(nom: Magasin | `${Magasin}-essai`): StockageJson {
  if (surNetlify()) return stockageBlobs(nom)
  return stockageFichiers(join(process.cwd(), '.data', nom))
}
