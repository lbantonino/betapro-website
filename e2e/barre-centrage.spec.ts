import { expect, test } from '@playwright/test'

/* La barre du haut, le centrage et le 9e élément « Un autre
   projet ? », vérifiés dans un vrai navigateur, sur ordinateur et sur
   téléphone : ce que les tests de composants ne voient pas (styles
   calculés, positions, clics à travers la barre). */

const NOIR = 'rgb(0, 0, 0)'
const LISERE = 'rgb(58, 53, 53)'
const HAUTEUR_TELEPHONE = 80
const HAUTEUR = 84

test('la barre est collée en haut, d’un bord à l’autre, et le reste après défilement', async ({ page, isMobile }) => {
  await page.goto('/fr')
  const barre = page.locator('[data-barre]')
  const attendu = { x: 0, y: 0, width: await page.evaluate(() => document.documentElement.clientWidth), height: isMobile ? HAUTEUR_TELEPHONE : HAUTEUR }
  expect(await barre.boundingBox()).toEqual(attendu)
  await page.mouse.wheel(0, 1500)
  await expect.poll(async () => (await page.evaluate(() => window.scrollY)) > 500).toBe(true)
  expect(await barre.boundingBox()).toEqual(attendu)
  if (isMobile) await expect(page.getByRole('button', { name: 'Ouvrir le menu' })).toBeVisible()
  else
    await expect(
      page.getByRole('navigation', { name: 'Menu principal' }).getByRole('link', { name: 'Contact' }),
    ).toBeVisible()
})

test('la barre, le panneau Services et le fond du site sont noirs ; un fin liseré souligne la barre sur téléphone seulement', async ({
  page,
  isMobile,
}) => {
  const barre = page.locator('[data-barre]')
  const fond = page.locator('body')
  for (const adresse of ['/fr', '/fr/mentions-legales']) {
    await page.goto(adresse)
    await expect(barre).toHaveCSS('background-color', NOIR)
    await page.mouse.wheel(0, 1500)
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(300)
    await expect(barre).toHaveCSS('background-color', NOIR)
    await expect(fond).toHaveCSS('background-color', NOIR)
    if (isMobile) await expect(barre).toHaveCSS('border-bottom', `1px solid ${LISERE}`)
    else await expect(barre).toHaveCSS('border-bottom-width', '0px')
    await expect(barre).toHaveCSS('border-top-width', '0px')
  }
  if (isMobile) return
  await page.getByRole('button', { name: 'Afficher les services' }).click()
  await expect(page.locator('.deroule-noir')).toHaveCSS('background-color', NOIR)
  await expect(page.locator('.deroule-noir')).toHaveCSS('border-bottom-width', '0px')
})

test('la page de connexion de l’administration garde son fond noir', async ({ page }) => {
  await page.goto('/admin/connexion')
  await expect(page.locator('body')).toHaveCSS('background-color', NOIR)
})

test('Contact : sur ordinateur, le texte à gauche, les coordonnées à droite, le tout dans l’écran d’un portable', async ({
  page,
  isMobile,
}) => {
  const titre = page.getByRole('heading', { level: 1 })
  const carte = page.getByRole('complementary', { name: 'Nos coordonnées' })
  const tailles = isMobile ? [page.viewportSize()!] : [{ width: 1440, height: 900 }, { width: 1366, height: 768 }, { width: 1280, height: 720 }, { width: 1366, height: 640 }]
  for (const taille of tailles) {
    await page.setViewportSize(taille)
    await page.goto('/fr/contact')
    const t = (await titre.boundingBox())!
    const c = (await carte.boundingBox())!
    if (isMobile) {
      expect(c.y).toBeGreaterThan(t.y + t.height)
      continue
    }
    const heros = (await titre.locator('xpath=ancestor::*[contains(@class,"hauteur-heros")]').boundingBox())!
    expect(heros.height, `${taille.width} × ${taille.height}`).toBe(taille.height)
    expect(t.x + t.width).toBeLessThan(c.x)
    expect(c.y).toBeGreaterThanOrEqual(HAUTEUR)
    expect(c.y + c.height).toBeLessThanOrEqual(taille.height)
  }
})

test('la photo du haut de page commence sous la barre', async ({ page, isMobile }) => {
  for (const adresse of ['/fr', '/fr/services']) {
    await page.goto(adresse)
    const photo = page.locator('main img').first().locator('..')
    expect((await photo.boundingBox())!.y).toBe(isMobile ? HAUTEUR_TELEPHONE : HAUTEUR)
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
  expect((await barre.boundingBox())!.height).toBe(HAUTEUR)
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

test('Réalisations : un menu déroulant filtre la galerie, et garde la largeur du plus long métier', async ({ page, isMobile }) => {
  await page.goto('/fr/realisations')
  const photos = page.getByRole('main').getByRole('figure')
  test.skip((await photos.count()) === 0, 'pas de photos dans cet environnement')
  const toutes = await photos.count()
  // De l'air entre la photo du haut et le filtre.
  const heros = (await page.getByRole('heading', { level: 1 }).locator('xpath=ancestor::*[contains(@class,"hauteur-heros")]').boundingBox())!
  const libelle = (await page.getByText('Filtrer par métier').filter({ visible: true }).first().boundingBox())!
  expect(libelle.y - (heros.y + heros.height)).toBeGreaterThanOrEqual(isMobile ? 40 : 72)
  if (isMobile) {
    await page.getByRole('combobox', { name: 'Filtrer par métier' }).selectOption('Toiture')
  } else {
    const bouton = page.getByRole('button', { name: /^Filtrer par métier/ })
    const largeur = (await bouton.boundingBox())!.width
    await bouton.click()
    await page.getByRole('group', { name: 'Filtrer par métier' }).getByRole('button', { name: 'Toiture' }).click()
    await expect(bouton).toHaveAccessibleName('Filtrer par métier Toiture')
    expect((await bouton.boundingBox())!.width).toBe(largeur)
  }
  await expect(page).toHaveURL(/\?metier=toiture$/)
  await expect.poll(() => photos.count()).toBeLessThan(toutes)
})

test('Réalisations : la mosaïque commence par une grande photo, et remplit toute la largeur', async ({ page, isMobile }) => {
  await page.goto('/fr/realisations')
  const photos = page.getByRole('main').getByRole('figure')
  test.skip((await photos.count()) < 5, 'pas assez de photos dans cet environnement')
  const cases = await photos.evaluateAll((l) => l.map((f) => { const b = f.getBoundingClientRect(); return { l: b.width, h: b.height, x: b.x } }))
  if (isMobile) expect(cases[0].l).toBeGreaterThan(cases[1].l * 1.9)
  else {
    expect(cases[0].x).toBeLessThan(cases[1].x)
    expect(cases[0].l).toBeGreaterThan(cases[1].l * 1.9)
    expect(cases[0].h).toBeGreaterThan(cases[1].h * 1.9)
  }
  // Aucun trou : la surface des photos et des espaces entre elles est celle de la grille.
  const trous = await photos.first().locator('..').evaluate((g) => {
    const r = g.getBoundingClientRect(); const e = parseFloat(getComputedStyle(g).columnGap)
    const somme = [...g.children].reduce((s, f) => { const b = f.getBoundingClientRect(); return s + (b.width + e) * (b.height + e) }, 0)
    return Math.abs((r.width + e) * (r.height + e) - somme) / somme
  })
  expect(trous).toBeLessThan(0.001)
})
