import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, test, type Page } from '@playwright/test'

const DOSSIER_DEMANDES = join(process.cwd(), '.data', 'demandes', 'demandes')

async function nombreDeDemandes(): Promise<number> {
  return (await readdir(DOSSIER_DEMANDES).catch(() => [])).filter((f) => f.endsWith('.json')).length
}

/** Passe à l'autre langue : FR / NL est dans la barre sur ordinateur, dans le menu ☰ sur téléphone. */
async function changerDeLangue(page: Page, nom: string, isMobile: boolean) {
  if (isMobile) await page.getByRole('button', { name: 'Ouvrir le menu' }).click()
  await page.getByRole('banner').getByRole('link', { name: nom, exact: true }).filter({ visible: true }).click()
}

/** Attend le jeton de Turnstile : sans lui, le serveur refuse la demande. */
async function attendreTurnstile(page: Page, formulaire: string) {
  await expect(page.locator(`${formulaire} input[name="cf-turnstile-response"]`)).not.toHaveValue('', {
    timeout: 20_000,
  })
}

test("l'accueil s'affiche, et le lien NL mène à /nl", async ({ page, isMobile }) => {
  await page.goto('/fr')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Bâtir.')
  await changerDeLangue(page, 'NL', isMobile)
  await expect(page).toHaveURL(/\/nl$/)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Bouwen.')
})

test('sur un métier, le lien NL mène à la même page en néerlandais', async ({ page, isMobile }) => {
  await page.goto('/fr/services/toiture')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Toiture')
  await changerDeLangue(page, 'NL', isMobile)
  await expect(page).toHaveURL(/\/nl\/diensten\/dakwerken$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dakwerken')
})

test('le formulaire de rappel rempli s’envoie et la demande est enregistrée', async ({ page }) => {
  const avant = await nombreDeDemandes()
  await page.goto('/fr#rappel')
  const rappel = page.locator('#rappel')
  await rappel.getByLabel('Nom').fill('Jean Essai')
  await rappel.getByLabel('Téléphone').fill('0470 12 34 56')
  await attendreTurnstile(page, '#rappel')
  await rappel.getByRole('button', { name: 'Demander un rappel' }).click()
  await expect(rappel.getByRole('status')).toContainText('BetaPro a bien reçu votre demande')
  await expect.poll(nombreDeDemandes).toBe(avant + 1)
})

test('un téléphone invalide donne une erreur sous le champ', async ({ page }) => {
  await page.goto('/fr/contact')
  const rappel = page.locator('#rappel')
  await rappel.getByLabel('Nom').fill('Jean Essai')
  await rappel.getByLabel('Téléphone').fill('12')
  await attendreTurnstile(page, '#rappel')
  await rappel.getByRole('button', { name: 'Demander un rappel' }).click()
  await expect(rappel.getByText('Ce numéro ne semble pas valide')).toBeVisible()
  await expect(rappel.getByLabel('Téléphone')).toHaveAttribute('aria-invalid', 'true')
})

test('la galerie s’ouvre en plein écran et se ferme avec Échap', async ({ page }) => {
  const reponse = await page.goto('/fr/realisations')
  test.skip(reponse?.status() === 404, 'Moins de 4 photos publiées : la galerie est cachée.')
  await page.getByRole('button', { name: /^Agrandir/ }).first().click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
})

test('une adresse inconnue affiche « Page introuvable » avec le statut 404', async ({ page }) => {
  const reponse = await page.goto('/fr/page-inconnue')
  expect(reponse?.status()).toBe(404)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Page introuvable')
})

test('sur téléphone, la barre du bas est visible et le menu s’ouvre', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Parcours propre au téléphone.')
  await page.goto('/fr')
  await expect(page.getByRole('navigation', { name: 'Nous contacter' })).toBeVisible()
  await page.getByRole('button', { name: 'Ouvrir le menu' }).click()
  const menu = page.getByRole('navigation', { name: 'Menu principal' }).filter({ visible: true })
  await expect(menu.getByRole('link', { name: 'Services', exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Ouvrir le menu' })).toBeVisible()
})

const PAGES = [
  '/fr',
  '/fr/services',
  '/fr/services/renovation-complete',
  '/fr/realisations',
  '/fr/contact',
  '/fr/mentions-legales',
  '/fr/confidentialite',
  '/nl',
  '/nl/diensten/dakwerken',
  '/nl/contact',
  '/nl/privacy',
]

test('aucune page ne déclenche la politique de sécurité du contenu', async ({ page }) => {
  test.setTimeout(120_000)
  const violations: string[] = []
  page.on('console', (m) => {
    if (m.text().includes('Content Security Policy')) violations.push(`${page.url()} : ${m.text()}`)
  })
  for (const adresse of PAGES) {
    await page.goto(adresse, { waitUntil: 'load' })
    /* Turnstile garde une requête ouverte : « networkidle » n'arrive jamais.
       On attend plutôt son jeton, preuve que ses scripts ont pu se charger. */
    for (const jeton of await page.locator('input[name="cf-turnstile-response"]').all()) {
      await expect(jeton).not.toHaveValue('', { timeout: 20_000 })
    }
  }
  expect(violations).toEqual([])
})
