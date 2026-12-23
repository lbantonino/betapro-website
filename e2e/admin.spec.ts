import { randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { espaceAdmin } from '../src/lib/admin/espace'
import { empreinte } from '../src/lib/admin/jetons'

/* Les parcours de l'admin, sur le site construit. Les identités sont celles
   de playwright.config.ts (jamais de vraies adresses). Les sessions et les
   jetons sont écrits ici, dans le magasin d'essai de l'admin : la préparation
   globale vide .data/, elle ne peut donc pas s'en charger. */
const CLIENT = { email: 'client@essai.test', prenom: 'Salvatore' }
const MAGASIN = join(process.cwd(), '.data', 'admin-essai')
const HEURE = 60 * 60_000

const ecrireJson = async (cle: string, valeur: unknown) => {
  const fichier = join(MAGASIN, `${cle}.json`)
  await mkdir(join(fichier, '..'), { recursive: true })
  await writeFile(fichier, JSON.stringify(valeur))
}

/* Une session valable 1 heure pour le client, et son cookie dans le navigateur. */
async function ouvrirSession(context: BrowserContext) {
  const cookie = randomBytes(32).toString('base64url')
  const maintenant = Date.now()
  await ecrireJson(`sessions/${empreinte(cookie)}`, {
    email: CLIENT.email,
    creeeLe: new Date(maintenant).toISOString(),
    expireLe: new Date(maintenant + HEURE).toISOString(),
  })
  await context.addCookies([
    { name: 'betapro_admin', value: cookie, domain: 'localhost', path: '/admin', httpOnly: true, secure: true, sameSite: 'Lax' },
  ])
}

/* Attend le jeton de Turnstile : sans lui, le serveur refuse la demande. */
async function attendreTurnstile(page: Page) {
  await expect(page.locator('form input[name="cf-turnstile-response"]')).not.toHaveValue('', { timeout: 20_000 })
}

const PROBLEME = 'Un problème est survenu'

test.beforeEach(async () => {
  /* « Déconnecter tous les appareils » bloque le client : on rouvre pour le test suivant. */
  await rm(join(MAGASIN, 'acces', 'blocage.json'), { force: true })
})

test('sans session, /admin renvoie vers la connexion et ne s’indexe pas', async ({ page }) => {
  const reponse = await page.goto('/admin')
  await expect(page).toHaveURL(/\/admin\/connexion$/)
  expect(reponse?.headers()['x-robots-tag']).toBe('noindex, nofollow')
})

test('les pages de l’admin portent leurs protections et ne restent dans aucun cache', async ({ page, context }) => {
  await ouvrirSession(context)
  const enTetes = (await page.goto('/admin'))!.headers()
  expect(enTetes['cache-control']).toContain('no-store')
  expect(enTetes['x-frame-options']).toBe('DENY')
  expect(enTetes['content-security-policy']).toContain("frame-ancestors 'none'")
  expect(enTetes['cross-origin-opener-policy']).toBe('same-origin')
  expect(enTetes['strict-transport-security']).toBe('max-age=31536000')
})

test('la connexion montre la photo du site sur ordinateur ; un téléphone ne la charge pas', async ({ page, isMobile }) => {
  const photos: string[] = []
  page.on('request', (r) => {
    if (r.url().startsWith('https://res.cloudinary.com/')) photos.push(r.url())
  })
  await page.goto('/admin/connexion')
  await attendreTurnstile(page)
  const photo = page.locator('img[src*="maison-contemporaine"]')
  if (isMobile) {
    await expect(photo).toBeHidden()
    expect(photos).toEqual([])
  } else {
    await expect(photo).toBeVisible()
    await expect.poll(() => photo.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0)
  }
})

test('une adresse inconnue reçoit le même message qu’une adresse autorisée', async ({ page }) => {
  await page.goto('/admin/connexion')
  await page.getByLabel('Votre adresse e-mail').fill('inconnu@essai.test')
  await attendreTurnstile(page)
  await page.getByRole('button', { name: 'Recevoir mon lien' }).click()
  await expect(page.getByRole('status')).toContainText(
    'Si cette adresse est autorisée, un lien vient de partir. Regardez aussi dans les courriers indésirables.',
  )
})

test('un lien inventé donne « Ce lien a expiré ou a déjà servi »', async ({ page }) => {
  await page.goto('/admin/lien#jeton-invente')
  await page.getByRole('button', { name: 'Me connecter' }).click()
  await expect(page.getByRole('status')).toContainText('Ce lien a expiré ou a déjà servi. Demandez-en un nouveau.')
})

test('un vrai lien de connexion ouvre la session, sans message d’erreur', async ({ page }) => {
  const jeton = randomBytes(32).toString('base64url')
  await ecrireJson(`jetons/${empreinte(jeton)}`, {
    usage: 'connexion',
    email: CLIENT.email,
    expireLe: new Date(Date.now() + 15 * 60_000).toISOString(),
  })
  await page.goto(`/admin/lien#${jeton}`)
  await page.getByRole('button', { name: 'Me connecter' }).click()
  await expect(page.getByText(PROBLEME)).toHaveCount(0)
  await expect(page).toHaveURL(/\/admin$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Bonjour ${CLIENT.prenom}`)
  await expect(page.getByText(PROBLEME)).toHaveCount(0)
})

test('avec une session : le menu par page, l’accueil et les services', async ({ page, context, isMobile }) => {
  await ouvrirSession(context)
  await page.goto('/admin')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Bonjour ${CLIENT.prenom}`)
  const menu = page.getByRole('navigation', { name: "Menu de l'admin" })
  for (const nom of [/^Accueil/, /^Services/, /^Réalisations/, /^Contact/, /Mes coordonnées/]) {
    await expect(menu.getByRole('link', { name: nom })).toBeVisible()
  }
  /* Un seul bouton rouge « Ajouter » : dans le menu sur téléphone, dans la colonne sur ordinateur. */
  await expect(page.getByRole('link', { name: /Ajouter des réalisations/ })).toHaveCount(1)

  /* Accueil : les 13 photos de la page, puis retour au menu. */
  await menu.getByRole('link', { name: /^Accueil/ }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Accueil')
  await expect(page.locator('main a[href^="/admin/photos/"]')).toHaveCount(13)
  await page.getByRole('link', { name: isMobile ? 'Menu' : 'Vue d’ensemble', exact: true }).click()
  await expect(page).toHaveURL(/\/admin$/)

  /* Services : les 8 services, puis la page Toiture. */
  await page.getByRole('navigation', { name: "Menu de l'admin" }).getByRole('link', { name: /^Services/ }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Services')
  await expect(page.locator('main a[href^="/admin/site/services/"]')).toHaveCount(8)
  await page.locator('main a[href="/admin/site/services/toiture"]').click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Toiture')
})

/* Les écrans de l'admin, un de chaque sorte. */
const ECRANS = [
  '/admin',
  '/admin/site/accueil',
  '/admin/site/services',
  '/admin/site/services/plafonnage-peinture-isolation',
  '/admin/site/realisations',
  '/admin/site/contact',
  '/admin/photos/plafonnage?retour=services/plafonnage-peinture-isolation',
  '/admin/photos/services/remplacer?depuis=mes-photos&retour=accueil',
  '/admin/ajouter?vers=galerie',
  '/admin/coordonnees',
  '/admin/corbeille',
  '/admin/photos/inconnue',
]

test('aucun écran ne déborde en largeur, du petit téléphone au grand écran', async ({ page, context, isMobile }) => {
  test.setTimeout(90_000)
  await ouvrirSession(context)
  for (const ecran of ECRANS) {
    await page.goto(ecran)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    for (const width of isMobile ? [320, 390, 768] : [1024, 1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 800 })
      const deborde = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(deborde, `${ecran} à ${width} px`).toBeLessThanOrEqual(0)
    }
  }
})

test('la colonne de navigation : toujours entière sur ordinateur, absente du téléphone', async ({ page, context, isMobile }) => {
  await ouvrirSession(context)
  await page.goto('/admin/site/services/toiture')
  const colonne = page.getByRole('complementary')
  if (isMobile) {
    await expect(colonne).toHaveCount(0)
    return
  }
  const lien = (name: string) => colonne.getByRole('link', { name, exact: true })
  const toutVisible = async () => {
    for (const nom of ['Ajouter des réalisations', 'Vue d’ensemble', 'Accueil', 'Services', 'Réalisations', 'Contact', 'Mes coordonnées', 'Corbeille']) {
      await expect(lien(nom)).toBeInViewport({ ratio: 1 })
    }
    await expect(colonne.getByText(CLIENT.email)).toBeInViewport({ ratio: 1 })
    await expect(colonne.getByRole('button', { name: 'Se déconnecter' })).toBeInViewport({ ratio: 1 })
  }

  /* Un petit portable : rien n'est caché, « Services » est marqué. */
  await page.setViewportSize({ width: 1280, height: 690 })
  await toutVisible()
  await expect(lien('Services')).toHaveAttribute('aria-current', 'true')
  await expect(lien('Toiture')).toBeHidden()
  /* Elle suit quand on défile. */
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await toutVisible()

  /* Une fenêtre haute : les 8 services se déplient, et rien ne disparaît. */
  await page.setViewportSize({ width: 1440, height: 940 })
  await toutVisible()
  await expect(lien('Toiture')).toHaveAttribute('aria-current', 'page')

  /* D'une page à l'autre, elle reste et marque la nouvelle page. */
  await lien('Carrelage').click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Carrelage')
  await expect(lien('Carrelage')).toHaveAttribute('aria-current', 'page')
  await lien('Corbeille').click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Corbeille')
  await expect(lien('Corbeille')).toHaveAttribute('aria-current', 'page')
})

test('sur un écran très large, la colonne de navigation reste à côté des photos', async ({ page, context, isMobile }) => {
  test.skip(Boolean(isMobile), 'Un écran très large : sur ordinateur seulement.')
  await page.setViewportSize({ width: 3440, height: 1288 })
  await ouvrirSession(context)
  await page.goto('/admin/site/accueil')
  const colonne = (await page.getByRole('complementary').boundingBox())!
  const titre = (await page.getByRole('heading', { level: 1 }).boundingBox())!
  expect(titre.x - (colonne.x + colonne.width)).toBeLessThan(200)
  /* Un écran de 1920 px, lui, garde la colonne au bord. */
  await page.setViewportSize({ width: 1920, height: 1080 })
  expect((await page.getByRole('complementary').boundingBox())!.x).toBe(0)
})

test('une adresse inconnue de l’admin le dit en français, sans perdre la navigation', async ({ page, context, isMobile }) => {
  await ouvrirSession(context)
  const reponse = await page.goto('/admin/photos/inconnue')
  expect(reponse?.status()).toBe(404)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("Cette page n'existe pas.")
  await expect(page.getByRole('complementary')).toHaveCount(isMobile ? 0 : 1)
})

test('sur ordinateur, on glisse une photo n’importe où dans la page pour l’ajouter', async ({ page, context, isMobile }) => {
  test.skip(Boolean(isMobile), 'Glisser-déposer : sur ordinateur seulement.')
  await ouvrirSession(context)
  await page.goto('/admin/ajouter?vers=galerie')
  await expect(page.getByText('Glissez vos photos ici, ou cliquez pour les choisir')).toBeVisible()
  /* Une vraie photo, dessinée ici : rien n'est envoyé tant qu'on ne publie pas. */
  const dataTransfer = await page.evaluateHandle(async () => {
    const toile = document.createElement('canvas')
    toile.width = 1600
    toile.height = 1200
    toile.getContext('2d')!.fillRect(0, 0, 1600, 1200)
    const image = await new Promise<Blob>((r) => toile.toBlob((b) => r(b!), 'image/jpeg'))
    const d = new DataTransfer()
    d.items.add(new File([image], 'chantier.jpg', { type: 'image/jpeg' }))
    return d
  })
  await page.dispatchEvent('body', 'dragover', { dataTransfer })
  await expect(page.getByText(/^Lâchez/)).toBeVisible()
  await page.dispatchEvent('body', 'drop', { dataTransfer })
  await expect(page.getByText('1 photo choisie')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Publier la photo' })).toBeInViewport()
})

/* Next a ses propres liens : la question doit passer avant eux, dans un vrai navigateur. */
test('des photos choisies ne se perdent pas d’un clic', async ({ page, context, isMobile }) => {
  await ouvrirSession(context)
  await page.goto('/admin/ajouter?vers=galerie')
  await page.getByLabel('Choisir dans la galerie').setInputFiles({ name: 'chantier.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('photo') })
  await page.getByLabel('Titre', { exact: true }).fill('Cuisine ouverte')

  const questions: string[] = []
  let partir = false
  page.on('dialog', (d) => {
    questions.push(d.message())
    return partir ? d.accept() : d.dismiss()
  })
  const lien = isMobile ? page.locator('header').getByRole('link', { name: 'Réalisations' }) : page.getByRole('complementary').getByRole('link', { name: 'Accueil', exact: true })
  await lien.click()
  expect(questions).toEqual(['Quitter cette page ? Vos photos ne sont pas encore publiées.'])
  await expect(page).toHaveURL(/\/admin\/ajouter\?vers=galerie$/)
  await expect(page.getByLabel('Titre', { exact: true })).toHaveValue('Cuisine ouverte')

  partir = true
  await lien.click()
  await expect(page).toHaveURL(isMobile ? /\/admin\/site\/realisations$/ : /\/admin\/site\/accueil$/)
  expect(questions).toHaveLength(2)
})

test('un nom de service long tient dans l’en-tête, sur un petit téléphone', async ({ page, context }) => {
  await ouvrirSession(context)
  /* 320 px : les plus petits téléphones encore courants. */
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/admin/photos/plafonnage?retour=services/plafonnage-peinture-isolation')
  const entete = page.locator('header')
  const retour = entete.getByRole('link', { name: 'Plafonnage, peinture, isolation' })
  const logo = entete.getByRole('img', { name: 'BetaPro' })
  const [h, r, l] = await Promise.all([entete.boundingBox(), retour.boundingBox(), logo.boundingBox()])
  /* Le lien reste dans les 64 px de l'en-tête, sans toucher le logo, qui garde sa taille. */
  expect(r!.y).toBeGreaterThanOrEqual(h!.y)
  expect(r!.y + r!.height).toBeLessThanOrEqual(h!.y + h!.height)
  expect(r!.x + r!.width).toBeLessThanOrEqual(l!.x)
  expect(l!.width).toBeGreaterThan(140)
})

test('les anciennes adresses redirigent', async ({ page, context }) => {
  await ouvrirSession(context)
  await page.goto('/admin/realisations')
  await expect(page).toHaveURL(/\/admin\/site\/realisations$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Réalisations')
  await page.goto('/admin/photos')
  await expect(page).toHaveURL(/\/admin$/)
})

test('« Déconnecter tous les appareils » ramène à la connexion, sans erreur', async ({ page, context }) => {
  await ouvrirSession(context)
  await page.goto('/admin')
  await page.getByRole('button', { name: 'Déconnecter tous les appareils' }).click()
  await expect(page).toHaveURL(/\/admin\/connexion$/)
  await expect(page.getByText(PROBLEME)).toHaveCount(0)
  /* La session est bien perdue : /admin renvoie de nouveau vers la connexion. */
  await page.goto('/admin')
  await expect(page).toHaveURL(/\/admin\/connexion$/)
})

/* Le parcours qui écrit pour de bon dans Cloudinary (espace d'essai). */
test.describe('réalisations (Cloudinary)', () => {
  const TITRE = `Essai e2e ${Date.now()}`
  const ETIQUETTE = 'essai-realisation'
  const DOSSIER = 'essai/betapro/realisations/'
  const PHOTO = join(process.cwd(), 'docs', 'maquette', 'photos-unsplash', 'realisations', 'radiateur.jpg')

  /* Les clés ne sont lues que pour ce parcours : on ne les affiche jamais. */
  try {
    process.loadEnvFile('.env.local')
  } catch {
    /* pas de .env.local : le parcours sera sauté */
  }
  const { CLOUDINARY_CLOUD_NAME: nuage, CLOUDINARY_API_KEY: cle, CLOUDINARY_API_SECRET: secret } = process.env
  const configure = Boolean(nuage && cle && secret)
  /* L'espace figé dans le site construit, calculé comme next.config.ts (une
     variable du processus passe avant .env.local). Hors de l'essai, l'envoi
     irait dans les vrais dossiers alors que le nettoyage ne vise que l'essai. */
  const essai =
    espaceAdmin({ ESPACE_ADMIN: process.env.ESPACE_ADMIN || (process.env.CONTEXT === 'production' ? 'production' : 'essai') }).nom === 'essai'

  /* Efface pour de bon les photos d'essai de ce passage, et rien d'autre :
     même étiquette, même dossier d'essai, même titre. */
  test.afterAll(async () => {
    if (!configure || !essai) return
    const { v2: cloudinary } = await import('cloudinary')
    cloudinary.config({ cloud_name: nuage, api_key: cle, api_secret: secret, secure: true })
    const { resources } = await cloudinary.api.resources_by_tag(ETIQUETTE, { context: true, max_results: 500 })
    for (const r of resources as { public_id: string; context?: { custom?: Record<string, string> } }[]) {
      if (r.public_id.startsWith(DOSSIER) && r.context?.custom?.titre_fr === TITRE) {
        await cloudinary.uploader.destroy(r.public_id, { invalidate: true })
      }
    }
  })

  test('choisir une photo dans la longue grille amène la suite à l’écran', async ({ page, context }) => {
    test.skip(!configure, 'Cloudinary n’est pas configuré (clés absentes de .env.local).')
    await ouvrirSession(context)
    await page.goto('/admin/photos/services/remplacer?depuis=mes-photos&retour=accueil')
    const photos = page.locator('main ul button:not([disabled])')
    test.skip((await photos.count()) === 0, 'Aucune réalisation dans l’espace d’essai.')
    await photos.first().click()
    await expect(page.getByRole('heading', { level: 2, name: /le point important/ })).toBeInViewport()
  })

  test('publier une photo, la supprimer, puis la restaurer', async ({ page, context, isMobile }) => {
    test.skip(!configure, 'Cloudinary n’est pas configuré (clés absentes de .env.local).')
    test.skip(!essai, 'L’admin construit n’écrit pas dans l’espace d’essai (ESPACE_ADMIN=production ?) : la photo de test irait sur le vrai site.')
    test.skip(!existsSync(PHOTO), 'La photo d’essai est introuvable.')
    test.skip(Boolean(isMobile), 'Parcours lancé une fois, sur ordinateur : il écrit dans Cloudinary.')
    test.setTimeout(120_000)

    await ouvrirSession(context)
    await page.goto('/admin/ajouter?vers=galerie')
    await page.getByLabel('Choisir dans la galerie').setInputFiles(PHOTO)
    await page.getByLabel('Titre', { exact: true }).fill(TITRE)
    /* Sans clé DeepL, le néerlandais peut être demandé à la main. */
    const titreNl = page.getByLabel('Titre en néerlandais')
    if (await titreNl.isVisible()) await titreNl.fill(`${TITRE} (nl)`)
    await page.getByRole('button', { name: 'Publier la photo' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toContainText('publiée', { timeout: 60_000 })

    /* Elle arrive en premier dans la galerie de l'écran Réalisations. */
    await page.getByRole('link', { name: 'Voir la page Réalisations' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Réalisations')
    const galerie = page.locator('main section').filter({ has: page.getByRole('heading', { level: 2, name: 'Galerie' }) })
    const premiere = galerie.locator('ul > li').first()
    await expect(premiere).toContainText(TITRE)

    /* Fiche, puis corbeille : un écran, pas une page introuvable. */
    await premiere.getByRole('link').first().click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Modifier la réalisation')

    /* « Masquer du site » relit la page : ce qui est tapé et pas enregistré reste. */
    const legende = page.getByLabel('Légende', { exact: true })
    await legende.fill('Pas encore enregistré')
    await page.getByRole('button', { name: 'Masquer du site' }).click()
    await expect(page.getByRole('button', { name: 'Publier sur le site' })).toBeEnabled()
    await page.waitForLoadState('networkidle')
    await expect(legende).toHaveValue('Pas encore enregistré')

    await page.getByRole('button', { name: 'Supprimer' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Supprimer' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Photo mise à la corbeille')

    /* Restaurer : la fiche revient. */
    await page.getByRole('button', { name: 'Restaurer' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Modifier la réalisation')
    await expect(page.getByLabel('Titre', { exact: true })).toHaveValue(TITRE)
  })
})

/* « Mes coordonnées » écrit dans le magasin d'essai de l'admin : le parcours n'a lieu
   que si le site construit y écrit (jamais sur le vrai site). Il ne change que le
   téléphone, donc aucune traduction n'est demandée, puis remet les valeurs d'origine
   (les coordonnées par défaut) et efface l'entrée du magasin d'essai. */
test.describe('mes coordonnées', () => {
  const essai =
    espaceAdmin({ ESPACE_ADMIN: process.env.ESPACE_ADMIN || (process.env.CONTEXT === 'production' ? 'production' : 'essai') }).nom === 'essai'
  const FICHIER = join(MAGASIN, 'coordonnees.json')

  test('un numéro invalide affiche son message ; un numéro valide arrive sur la page Contact', async ({ page, context, isMobile }) => {
    test.skip(!essai, 'L’admin construit n’écrit pas dans l’espace d’essai (ESPACE_ADMIN=production ?) : les coordonnées iraient sur le vrai site.')
    test.skip(Boolean(isMobile), 'Parcours lancé une fois, sur ordinateur : il écrit dans le magasin d’essai.')
    test.setTimeout(120_000)

    await ouvrirSession(context)
    try {
      await page.goto('/admin')
      await page.getByRole('navigation', { name: "Menu de l'admin" }).getByRole('link', { name: /Mes coordonnées/ }).click()
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mes coordonnées')

      const telephone = page.getByLabel('Téléphone', { exact: true })
      await telephone.fill('+33 6 12 34 56 78')
      await page.getByRole('button', { name: 'Enregistrer' }).click()
      await expect(page.locator('main').getByRole('alert')).toContainText('Ce numéro de téléphone n’est pas valable.')

      await telephone.fill('0470 12 34 56')
      await page.getByRole('button', { name: 'Enregistrer' }).click()
      await expect(page.locator('main').getByRole('status')).toContainText('Enregistré. Le site est à jour dans moins d’une minute.')

      await expect(async () => {
        await page.goto('/fr/contact')
        await expect(page.getByText('+32 470 12 34 56').first()).toBeVisible({ timeout: 2_000 })
      }).toPass({ timeout: 30_000 })
    } finally {
      /* Les valeurs d'origine : on réenregistre le numéro par défaut par l'écran (le site se
         rafraîchit), puis on efface l'entrée, pour que le magasin d'essai redevienne vide. */
      try {
        await page.goto('/admin/coordonnees')
        await page.getByLabel('Téléphone', { exact: true }).fill('0477 49 24 32')
        await page.getByRole('button', { name: 'Enregistrer' }).click()
        await expect(page.locator('main').getByRole('status')).toContainText('Enregistré.')
      } finally {
        await rm(FICHIER, { force: true })
      }
    }
  })
})
