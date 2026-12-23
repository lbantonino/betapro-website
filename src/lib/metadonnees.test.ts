import { beforeEach, describe, expect, it, vi } from 'vitest'
import { p } from '@/lib/photos/essai'

const photos = vi.hoisted(() => ({ liste: [] as unknown[] }))
vi.mock('@/lib/photos/lister', () => ({ photosDuSite: async () => photos.liste }))

const { metadonnees } = await import('./metadonnees')
const { default: sitemap } = await import('@/app/sitemap')
const { default: robots } = await import('@/app/robots')

beforeEach(() => {
  vi.unstubAllEnvs()
  vi.stubEnv('SITE_URL', '')
  vi.stubEnv('URL', '')
  vi.stubEnv('CLOUDINARY_CLOUD_NAME', 'demo')
  photos.liste = []
})

describe('metadonnees', () => {
  it('donne le titre, l’adresse canonique et les deux langues', () => {
    const m = metadonnees('metier', 'fr', 'toiture')
    expect(m.alternates).toEqual({
      canonical: 'http://localhost:3000/fr/services/toiture',
      languages: {
        'fr-BE': 'http://localhost:3000/fr/services/toiture',
        'nl-BE': 'http://localhost:3000/nl/diensten/dakwerken',
      },
    })
    expect(m.title).toBe('Toiture · BetaPro')
    expect(m.description).toBeTruthy()
    expect(JSON.stringify(m.openGraph)).toContain('betapro/site/maison-contemporaine')
  })

  it('suit SITE_URL et décrit chaque page dans sa langue', () => {
    vi.stubEnv('SITE_URL', 'https://betapro.be/')
    expect(metadonnees('services', 'nl').alternates?.canonical).toBe('https://betapro.be/nl/diensten')
    expect(metadonnees('contact', 'nl').title).toBe('Contact · BetaPro')
    expect(metadonnees('accueil', 'fr').title).toEqual({ absolute: expect.stringContaining('BetaPro') })
  })
})

describe('sitemap', () => {
  it('liste les pages des deux langues, sans Réalisations tant que la galerie est cachée', async () => {
    const urls = (await sitemap()).map((e) => e.url)
    expect(urls).toContain('http://localhost:3000/nl/contact')
    expect(urls.some((u) => /a-propos|over-ons/.test(u))).toBe(false)
    expect(urls).toContain('http://localhost:3000/fr/services/renovation-complete')
    expect(urls.some((u) => u.includes('realisati'))).toBe(false)
    photos.liste = [p(), p(), p(), p()]
    expect((await sitemap()).map((e) => e.url)).toContain('http://localhost:3000/nl/realisaties')
  })
})

describe('metadonnees, photo de partage', () => {
  it("prend la photo du héros choisie dans l'admin", () => {
    const m = metadonnees('accueil', 'fr', undefined, { publicId: 'betapro/site/neuve', alt: { fr: 'A', nl: 'B' } })
    const image = (m.openGraph!.images as { url: string; alt: string }[])[0]
    expect(image.url).toContain('calque-partage-2-fr/')
    expect(image.url).toMatch(/betapro\/site\/neuve$/)
    expect(image.alt).toBe('BetaPro, votre entrepreneur en construction et rénovation, partout en Belgique. A')
  })

  it('prend le calque et le texte néerlandais sur une page en néerlandais', () => {
    const m = metadonnees('contact', 'nl', undefined, { publicId: 'x', alt: { fr: 'A', nl: 'B' } })
    const image = (m.openGraph!.images as { url: string; alt: string }[])[0]
    expect(image.url).toContain('calque-partage-2-nl/')
    expect(image.alt).toBe('BetaPro, uw aannemer voor bouw en renovatie, in heel België. B')
  })
})

describe('robots', () => {
  it("interdit tout tant que l'indexation n'est pas ouverte", () => {
    expect(robots().rules).toEqual({ userAgent: '*', disallow: '/' })
    vi.stubEnv('INDEXATION', '1')
    expect(robots().rules).toEqual({ userAgent: '*', allow: '/', disallow: '/admin' })
    expect(robots().sitemap).toBe('http://localhost:3000/sitemap.xml')
  })

  it("garde l'admin hors des moteurs de recherche, même quand l'indexation est ouverte", () => {
    vi.stubEnv('INDEXATION', '1')
    expect((robots().rules as { disallow: string }).disallow).toContain('/admin')
  })
})
