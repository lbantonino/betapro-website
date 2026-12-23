import { existsSync } from 'node:fs'
import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, test, type Page } from '@playwright/test'

const DOSSIER_DEMANDES = join(process.cwd(), '.data', 'demandes-essai', 'demandes')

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

/* Un jeton de Turnstile ne sert qu'une fois, et ce formulaire en demande deux :
   un pour envoyer les photos, un pour la demande. Cloudinary est remplacé ici :
   rien ne part vers le vrai compte. */
test('une demande de devis avec deux photos s’envoie, et Cloudinary efface leur position GPS', async ({ page }) => {
  test.skip(!existsSync('.env.local'), 'Cloudinary n’est pas configuré (pas de .env.local) : rien ne peut être signé.')
  const envois: Record<string, string>[] = []
  await page.route('https://api.cloudinary.com/**', async (route) => {
    const corps = route.request().postDataBuffer()?.toString('latin1') ?? ''
    const champs = Object.fromEntries([...corps.matchAll(/name="([\w]+)"\r\n\r\n([^\r]*)\r\n/g)].map((m) => [m[1], m[2]]))
    envois.push(champs)
    await route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      json: { public_id: `${champs.folder}/${champs.public_id}` },
    })
  })

  const avant = await nombreDeDemandes()
  await page.goto('/fr/contact')
  const devis = page.locator('#devis')
  await devis.getByLabel('Nom').fill('Jean Essai')
  await devis.getByLabel('Téléphone').fill('0470 12 34 56')
  await devis.getByLabel('E-mail').fill('jean@essai.test')
  await devis.getByLabel('Commune').fill('Dilbeek')
  await devis.getByText('Toiture', { exact: true }).click()
  await devis.getByLabel('Description du projet').fill('Une fuite au-dessus de la cuisine.')
  await devis.locator('input[type="file"]').setInputFiles([
    { name: 'toit.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('photo 1') },
    { name: 'cuisine.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('photo 2') },
  ])
  await attendreTurnstile(page, '#devis')
  await devis.getByRole('button', { name: 'Demander un devis' }).click()

  await expect(devis.getByRole('status')).toContainText('Demande de devis envoyée', { timeout: 30_000 })
  await expect.poll(nombreDeDemandes).toBe(avant + 1)
  expect(envois).toHaveLength(2)
  expect(new Set(envois.map((e) => e.public_id)).size).toBe(2)
  for (const e of envois) {
    expect(e.folder).toMatch(/^betapro\/demandes\/[0-9a-f-]{36}$/)
    expect(e.type).toBe('authenticated')
    expect(e.transformation).toContain('fl_force_strip')
  }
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
