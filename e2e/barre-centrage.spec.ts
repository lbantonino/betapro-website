import { expect, test } from '@playwright/test'

/* La barre noire du haut, le centrage et le 9e élément « Un autre
   projet ? », vérifiés dans un vrai navigateur, sur ordinateur et sur
   téléphone : ce que les tests de composants ne voient pas (styles
   calculés, positions, clics à travers la barre). */

test('la barre, noire et sans contour, reste en place : collée en haut sur téléphone, flottante sur ordinateur', async ({
  page,
  isMobile,
}) => {
  await page.goto('/fr')
  const barre = page.locator('[data-barre]')
  const largeur = page.viewportSize()!.width
  const mesurer = async () => {
    const b = (await barre.boundingBox())!
    const style = await barre.evaluate((e) => {
      const s = getComputedStyle(e)
      return { fond: s.backgroundColor, contour: s.borderTopWidth, coins: s.borderTopLeftRadius }
    })
    return { haut: b.y, gauche: b.x, droite: largeur - b.x - b.width, hauteur: b.height, ...style }
  }
  const attendu = isMobile
    ? { haut: 0, gauche: 0, droite: 0, hauteur: 60, coins: '0px' }
    : { haut: 16, gauche: 56, droite: 56, hauteur: 84, coins: '10px' }
  expect(await mesurer()).toEqual({ ...attendu, fond: 'rgb(0, 0, 0)', contour: '0px' })
  await page.mouse.wheel(0, 1500)
  await expect.poll(async () => (await page.evaluate(() => window.scrollY)) > 500).toBe(true)
  expect(await mesurer()).toEqual({ ...attendu, fond: 'rgb(0, 0, 0)', contour: '0px' })
  if (isMobile) await expect(page.getByRole('button', { name: 'Ouvrir le menu' })).toBeVisible()
  else
    await expect(
      page.getByRole('navigation', { name: 'Menu principal' }).getByRole('link', { name: 'Contact' }),
    ).toBeVisible()
})

test('la photo du haut de page commence sous la barre collée, ou tout en haut sous la barre flottante', async ({
  page,
  isMobile,
}) => {
  for (const adresse of ['/fr', '/fr/services']) {
    await page.goto(adresse)
    const photo = page.locator('main img').first().locator('..')
    expect((await photo.boundingBox())!.y).toBe(isMobile ? 60 : 0)
  }
})

test('le haut de l’accueil prend tout l’écran, le titre centré commence sous la barre', async ({ page }) => {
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
  expect((await barre.boundingBox())!.height).toBe(84)
  expect(await barre.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true)
  await expect(
    page.getByRole('navigation', { name: 'Menu principal' }).getByRole('link', { name: 'Contact' }),
  ).toBeInViewport()
})

test('sur une tablette, la carte rouge prend toute la largeur des services', async ({ page, isMobile }) => {
  test.skip(isMobile, 'largeur tablette fixée sur le projet ordinateur')
  await page.setViewportSize({ width: 820, height: 1180 })
  await page.goto('/fr/services')
  const carte = page.getByRole('main').getByRole('link', { name: /Un autre projet/ })
  const liste = (await page.getByRole('main').getByRole('list').first().boundingBox())!
  expect((await carte.boundingBox())!.width).toBeCloseTo(liste.width, 0)
})

test('sur une page légale, la colonne de texte est au milieu', async ({ page }) => {
  await page.goto('/fr/mentions-legales')
  const section = (await page.getByRole('heading', { level: 2, name: 'Hébergement' }).locator('..').boundingBox())!
  expect(Math.abs(section.x + section.width / 2 - page.viewportSize()!.width / 2)).toBeLessThan(3)
})

test('le menu ☰ couvre l’écran sous la barre, et « Un autre projet ? » mène au devis', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'le bouton ☰ n’existe que sur téléphone')
  await page.goto('/fr')
  await page.getByRole('button', { name: 'Ouvrir le menu' }).click()
  const menu = page.locator('.menu-plein')
  const ecran = page.viewportSize()!
  expect(await menu.boundingBox()).toEqual({ x: 0, y: 0, width: ecran.width, height: ecran.height })
  await menu.getByRole('link', { name: /Un autre projet/ }).click()
  await expect(page).toHaveURL(/\/fr\/contact#devis$/)
  await expect(menu).toBeHidden()
  await expect(page.locator('#titre-devis')).toBeInViewport()
})

test('téléphone tourné, menu ☰ ouvert : la croix reste et le referme', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'le bouton ☰ n’existe que sur téléphone')
  await page.goto('/fr')
  await page.getByRole('button', { name: 'Ouvrir le menu' }).click()
  await page.setViewportSize({ width: 844, height: 390 })
  await page.getByRole('button', { name: 'Fermer le menu' }).click()
  await expect(page.locator('.menu-plein')).toBeHidden()
})

test('téléphone en paysage : le panneau Services défile jusqu’au dernier carré et se ferme au toucher', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'écran bas et tactile')
  await page.setViewportSize({ width: 844, height: 390 })
  await page.goto('/fr')
  const bouton = page.getByRole('button', { name: 'Afficher les services' })
  await bouton.tap()
  await expect(bouton).toHaveAttribute('aria-expanded', 'true')
  const dernier = page.getByRole('banner').getByRole('link', { name: /Un autre projet/ }).filter({ visible: true })
  await dernier.scrollIntoViewIfNeeded()
  await expect(dernier).toBeInViewport()
  await page.getByRole('banner').getByRole('link', { name: 'BetaPro' }).first().dispatchEvent('pointerdown')
  await expect(bouton).toHaveAttribute('aria-expanded', 'false')
})
