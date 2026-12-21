import { expect, test } from '@playwright/test'

/* La barre noire flottante, le centrage et le 9e élément « Un autre
   projet ? », vérifiés dans un vrai navigateur, sur ordinateur et sur
   téléphone : ce que les tests de composants ne voient pas (styles
   calculés, positions, clics à travers la barre). */

test('la barre flotte, noire et opaque, détachée des bords, en haut et après défilement', async ({
  page,
  isMobile,
}) => {
  await page.goto('/fr')
  const barre = page.locator('[data-barre]')
  const largeur = page.viewportSize()!.width
  const position = async () => {
    const b = (await barre.boundingBox())!
    return { haut: b.y > 0, gauche: b.x > 0, droite: b.x + b.width < largeur }
  }
  expect(await barre.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(0, 0, 0)')
  expect(await position()).toEqual({ haut: true, gauche: true, droite: true })
  const avant = (await barre.boundingBox())!.y
  await page.mouse.wheel(0, 1500)
  await expect.poll(async () => (await page.evaluate(() => window.scrollY)) > 500).toBe(true)
  expect((await barre.boundingBox())!.y).toBe(avant)
  expect(await barre.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(0, 0, 0)')
  if (isMobile) await expect(page.getByRole('button', { name: 'Ouvrir le menu' })).toBeVisible()
  else
    await expect(
      page.getByRole('navigation', { name: 'Menu principal' }).getByRole('link', { name: 'Contact' }),
    ).toBeVisible()
})

test('la photo de l’accueil passe sous la barre, le titre centré commence en dessous', async ({ page }) => {
  await page.goto('/fr')
  const barre = (await page.locator('[data-barre]').boundingBox())!
  const titre = page.getByRole('heading', { level: 1 })
  const heros = (await titre.locator('xpath=ancestor::section[1]').boundingBox())!
  expect(heros.y).toBe(0)
  expect((await titre.boundingBox())!.y).toBeGreaterThanOrEqual(barre.y + barre.height)
  expect(await titre.evaluate((e) => getComputedStyle(e).textAlign)).toBe('center')
  const t = (await titre.boundingBox())!
  const largeur = page.viewportSize()!.width
  expect(Math.abs(t.x + t.width / 2 - largeur / 2)).toBeLessThan(3)
})

test('le mot de la page en cours est rouge, sans fond', async ({ page, isMobile }) => {
  test.skip(isMobile, 'liens visibles sur ordinateur seulement')
  await page.goto('/fr/services')
  const menu = page.getByRole('navigation', { name: 'Menu principal' })
  const lien = menu.getByRole('link', { name: 'Services' })
  expect(await lien.evaluate((e) => getComputedStyle(e).color)).toBe('rgb(162, 51, 51)')
  expect(await lien.locator('..').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgba(0, 0, 0, 0)')
})

test('titres hors des cartes : centrés sur téléphone, à gauche sur ordinateur', async ({ page, isMobile }) => {
  await page.goto('/fr')
  const alignement = await page
    .getByRole('heading', { level: 2, name: 'Tous les corps de métier' })
    .evaluate((e) => getComputedStyle(e).textAlign)
  expect(alignement).toBe(isMobile ? 'center' : 'left')
})

test('la 9e carte mène au formulaire de devis, visible sous la barre', async ({ page }) => {
  await page.goto('/fr/services')
  await page.getByRole('link', { name: /Un autre projet \?/ }).last().click()
  await expect(page).toHaveURL(/\/fr\/contact#devis$/)
  const barre = (await page.locator('[data-barre]').boundingBox())!
  const titre = page.locator('#titre-devis')
  await expect(titre).toBeInViewport()
  expect((await titre.boundingBox())!.y).toBeGreaterThanOrEqual(barre.y + barre.height)
})

test('le panneau Services couvre la page et ses carrés restent cliquables', async ({ page, isMobile }) => {
  test.skip(isMobile, 'panneau sur ordinateur seulement')
  await page.goto('/fr')
  await page.mouse.wheel(0, 800)
  await page.getByRole('button', { name: 'Afficher les services' }).click()
  await page.getByRole('link', { name: 'Toiture' }).first().click()
  await expect(page).toHaveURL(/\/fr\/services\/toiture$/)
})

test('sur une tablette, la barre tient sur une ligne', async ({ page, isMobile }) => {
  test.skip(isMobile, 'largeur tablette fixée sur le projet ordinateur')
  await page.setViewportSize({ width: 768, height: 1024 })
  await page.goto('/fr')
  const barre = page.locator('[data-barre]')
  expect((await barre.boundingBox())!.height).toBeLessThanOrEqual(69)
  expect(await barre.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true)
  await expect(
    page.getByRole('navigation', { name: 'Menu principal' }).getByRole('link', { name: 'Contact' }),
  ).toBeInViewport()
})
