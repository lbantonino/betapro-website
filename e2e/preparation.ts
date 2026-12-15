import { rm } from 'node:fs/promises'
import { join } from 'node:path'

/* Repart d'un dossier .data/ vide : demandes et compteurs anti-abus. */
export default async function preparation() {
  await rm(join(process.cwd(), '.data'), { recursive: true, force: true })
}
