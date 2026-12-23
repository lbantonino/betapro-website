// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { METIERS } from '@/content/metiers'
import { metierDeLAdresse } from '@/lib/admin/ecrans'
import { p } from '@/lib/photos/essai'
import type { Photo } from '@/lib/photos/types'
import { EcranAccueil } from './EcranAccueil'
import { EcranContact } from './EcranContact'
import { EcranRealisations } from './EcranRealisations'
import { EcranService } from './EcranService'
import { EcranServices } from './EcranServices'

vi.mock('next/navigation', async (orig) => ({
  ...(await orig<typeof import('next/navigation')>()),
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}))

const titres = () => screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
const liensVers = (debut: string) => screen.getAllByRole('link').filter((a) => a.getAttribute('href')?.startsWith(debut))
const galerie = (n: number, plus: Partial<Photo> = {}) => Array.from({ length: n }, () => p({ surService: false, ...plus }))
const deplacer = vi.fn()

describe('EcranAccueil', () => {
  it('montre les sections de l’accueil dans l’ordre du site, et 13 photos qui reviennent à l’accueil', () => {
    render(<EcranAccueil choix={{}} photos={[]} />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Accueil')
    expect(titres()).toEqual(['Haut de page', 'Les tuiles des métiers', 'Les cartes', 'Mosaïque des réalisations', 'Être rappelé'])
    const photos = liensVers('/admin/photos/')
    expect(photos).toHaveLength(13)
    for (const a of photos) expect(a.getAttribute('href')).toMatch(/\?retour=accueil$/)
    expect(screen.getByRole('link', { name: /^Menu$/ }).getAttribute('href')).toBe('/admin')
  })

  it('la mosaïque mène à la galerie et compte ses photos hors corbeille', () => {
    render(<EcranAccueil choix={{}} photos={[...galerie(5), ...galerie(1, { corbeilleLe: '2026-12-10T10:00:00Z' }), p({ surRealisations: false })]} />)
    const carte = screen.getByRole('link', { name: /Reprend la galerie de la page Réalisations/ })
    expect(carte.getAttribute('href')).toBe('/admin/site/realisations')
    expect(within(carte).getByText('5 photos dans la galerie')).toBeVisible()
    expect(screen.getByText('Apparaît dès 4 photos dans la galerie. Son fond par défaut est la photo « Rénovation complète » des cartes.')).toBeVisible()
  })

  it('dit d’où viennent les photos de la carte « Un seul service »', () => {
    render(<EcranAccueil choix={{}} photos={[]} />)
    expect(
      screen.getByText('La carte « Un seul service » montre les photos des métiers : changez-les dans « Les tuiles des métiers ».'),
    ).toBeVisible()
  })

  it('si les réalisations n’ont pas pu être lues, le dit sans planter', () => {
    render(<EcranAccueil choix={{}} photos={null} />)
    expect(screen.getByText('Impossible de charger les photos pour l’instant.')).toBeVisible()
  })
})

describe('EcranServices', () => {
  it('une ligne par service, dans l’ordre du site, avec le nombre de réalisations vraiment sur sa page', () => {
    const toiture = (plus: Partial<Photo> = {}) => p({ metier: 'toiture', ...plus })
    render(
      <EcranServices
        choix={{}}
        demoVisibles={false}
        photos={[
          toiture({ surRealisations: false }),
          toiture(),
          toiture(),
          toiture({ surService: false }),
          toiture({ publiee: false }),
          toiture({ demo: true }),
          toiture({ corbeilleLe: '2026-12-10T10:00:00.000Z' }),
          p({ metier: 'carrelage' }),
          p({ metier: 'carrelage' }),
        ]}
      />,
    )
    expect(titres()).toEqual(['Haut de page', 'Les services'])
    const services = liensVers('/admin/site/services/')
    expect(services.map((a) => a.getAttribute('href'))).toEqual(METIERS.map((m) => `/admin/site/services/${m.id}`))
    expect(within(services[1]).getByText('3 réalisations sur la page')).toBeVisible()
    /* 2 photos de carrelage : la section ne s'affiche qu'à partir de 3. */
    expect(within(services[2]).getByText('0 réalisation sur la page')).toBeVisible()
    expect(liensVers('/admin/photos/').map((a) => a.getAttribute('href'))).toEqual(['/admin/photos/services?retour=services'])
  })
})

describe('EcranService', () => {
  it('si les photos du site n’ont pas pu être lues, le dit et garde la liste des réalisations', () => {
    render(<EcranService metier="toiture" choix={null} photos={[p({ metier: 'toiture', titre: { fr: 'Toit plat', nl: 'Plat dak' } })]} deplacer={deplacer} demoVisibles />)
    expect(screen.getAllByText('Impossible de charger les photos pour l’instant.')).toHaveLength(2)
    expect(liensVers('/admin/photos/')).toHaveLength(0)
    expect(screen.getByText('Toit plat')).toBeVisible()
  })

  it('la page Toiture : haut de page, ses réalisations avec « Ajouter », être rappelé', () => {
    render(<EcranService metier="toiture" choix={{}} photos={[p({ metier: 'toiture', titre: { fr: 'Toit plat', nl: 'Plat dak' } })]} deplacer={deplacer} demoVisibles />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Toiture')
    expect(screen.getByRole('link', { name: /^Services$/ }).getAttribute('href')).toBe('/admin/site/services')
    expect(titres()).toEqual(['Haut de page', 'Nos réalisations en toiture', 'Être rappelé'])
    expect(screen.getByRole('link', { name: 'Ajouter' }).getAttribute('href')).toBe('/admin/ajouter?vers=service&metier=toiture')
    expect(screen.getByText('Toit plat')).toBeVisible()
    expect(screen.getByText('La section apparaît dès 3 photos.')).toBeVisible()
    expect(liensVers('/admin/photos/').map((a) => a.getAttribute('href'))).toEqual([
      '/admin/photos/toiture?retour=services/toiture',
      '/admin/photos/rappel?retour=services/toiture',
    ])
  })

  it('sans réalisation : le dit', () => {
    render(<EcranService metier="electricite" choix={{}} photos={[]} deplacer={deplacer} demoVisibles />)
    expect(screen.getByText('Aucune réalisation sur cette page pour l’instant.')).toBeVisible()
  })
})

describe('EcranRealisations', () => {
  it('si les photos du site n’ont pas pu être lues, le dit et garde la galerie', () => {
    render(<EcranRealisations choix={null} photos={galerie(2)} filtre={null} deplacer={deplacer} demoVisibles />)
    expect(screen.getByText('Impossible de charger les photos pour l’instant.')).toBeVisible()
    expect(liensVers('/admin/photos/')).toHaveLength(0)
    expect(liensVers('/admin/realisations/')).toHaveLength(2)
  })

  it('haut de page et galerie avec « Ajouter » vers la galerie', () => {
    render(<EcranRealisations choix={{}} photos={galerie(2)} filtre={null} deplacer={deplacer} demoVisibles />)
    expect(titres()).toEqual(['Haut de page', 'Galerie'])
    expect(screen.getByRole('link', { name: 'Ajouter' }).getAttribute('href')).toBe('/admin/ajouter?vers=galerie')
    expect(screen.getByText('La galerie, son lien dans le menu du site et la mosaïque de l’accueil apparaissent dès 4 photos.')).toBeVisible()
  })

  it('les textes de liste vide, avec et sans filtre', () => {
    const { unmount } = render(<EcranRealisations choix={{}} photos={galerie(2)} filtre="toiture" deplacer={deplacer} demoVisibles />)
    expect(screen.getByText('Aucune réalisation de ce métier dans la galerie.')).toBeVisible()
    unmount()
    render(<EcranRealisations choix={{}} photos={[]} filtre={null} deplacer={deplacer} demoVisibles />)
    expect(screen.getByText('Aucune réalisation dans la galerie pour l’instant.')).toBeVisible()
  })
})

describe('EcranContact', () => {
  it('haut de page, être rappelé et le lien vers Mes coordonnées', () => {
    render(<EcranContact choix={{}} />)
    expect(titres()).toEqual(['Haut de page', 'Être rappelé'])
    expect(liensVers('/admin/photos/').map((a) => a.getAttribute('href'))).toEqual([
      '/admin/photos/contact?retour=contact',
      '/admin/photos/rappel?retour=contact',
    ])
    expect(screen.getByRole('link', { name: /Les coordonnées affichées se changent dans Mes coordonnées/ }).getAttribute('href')).toBe('/admin/coordonnees?retour=contact')
  })
})

describe('metierDeLAdresse', () => {
  it('accepte un métier connu, refuse le reste', () => {
    expect(metierDeLAdresse('toiture')).toBe('toiture')
    for (const s of ['inconnu', '', '../toiture']) expect(metierDeLAdresse(s)).toBeNull()
  })
})
