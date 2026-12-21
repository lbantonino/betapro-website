import { expect, test } from '@playwright/test'

/* La barre noire collante, le centrage et le 9e élément « Un autre
   projet ? », vérifiés dans un vrai navigateur, sur ordinateur et sur
   téléphone : ce que les tests de composants ne voient pas (styles
   calculés, positions, clics à travers la barre). */

test('la barre reste noire et opaque, en haut et après défilement', async ({ page, isMobile }) => {
  await page.goto('/fr')
  const barre = page.locator('header').first()
  const style = () =>
    barre.evaluate((e) => {
      const s = getComputedStyle(e)
      return { fond: s.backgroundColor, position: s.position }
    })
  expect(await style()).toEqual({ fond: 'rgb(0, 0, 0)', position: 'sticky' })
  await page.mouse.wheel(0, 1500)
  await expect.poll(async () => (await barre.boundingBox())!.y).toBe(0)
  expect((await style()).fond).toBe('rgb(0, 0, 0)')
  if (isMobile) await expect(page.getByRole('button', { name: 'Ouvrir le menu' })).toBeVisible()
  else
    await expect(
      page.getByRole('navigation', { name: 'Menu principal' }).getByRole('link', { name: 'Contact' }),
    ).toBeVisible()
})

test('le haut de l’accueil commence sous la barre, texte centré', async ({ page }) => {
  await page.goto('/fr')
  const barre = (await page.locator('header').first().boundingBox())!
  const titre = page.getByRole('heading', { level: 1 })
  const heros = (await titre.locator('xpath=ancestor::section[1]').boundingBox())!
  expect(heros.y).toBeGreaterThanOrEqual(barre.y + barre.height - 1)
  expect(await titre.evaluate((e) => getComputedStyle(e).textAlign)).toBe('center')
  const t = (await titre.boundingBox())!
  const largeur = page.viewportSize()!.width
  expect(Math.abs(t.x + t.width / 2 - largeur / 2)).toBeLessThan(3)
})

test('la page en cours est un rectangle rouge', async ({ page, isMobile }) => {
  test.skip(isMobile, 'liens visibles sur ordinateur seulement')
  await page.goto('/fr/services')
  const menu = page.getByRole('navigation', { name: 'Menu principal' })
  const rectangle = menu.getByRole('link', { name: 'Services' }).locator('..')
  expect(await rectangle.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(162, 51, 51)')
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
  const barre = (await page.locator('header').first().boundingBox())!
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
  const barre = page.locator('header').first()
  expect((await barre.boundingBox())!.height).toBeLessThanOrEqual(81)
  expect(await barre.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true)
  await expect(
    page.getByRole('navigation', { name: 'Menu principal' }).getByRole('link', { name: 'Contact' }),
  ).toBeInViewport()
})
