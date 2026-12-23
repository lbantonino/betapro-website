// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { generateStaticParams as paramsFr } from '@/app/(fr)/fr/services/[metier]/page'
import { generateStaticParams as paramsNl } from '@/app/(nl)/nl/diensten/[metier]/page'
import { COORDONNEES_PAR_DEFAUT } from '@/content/entreprise'
import { IMAGES } from '@/content/images'
import { metierDepuisSlug, metierParId } from '@/content/metiers'
import { p } from '@/lib/photos/essai'
import { premierePhrase, VueMetier } from './VueMetier'
import { VueServices } from './VueServices'

beforeEach(() => vi.stubEnv('CLOUDINARY_CLOUD_NAME', 'demo'))

describe('metierDepuisSlug', () => {
  it('retrouve le métier par son adresse dans la bonne langue', () => {
    expect(metierDepuisSlug('dakwerken', 'nl')).toBe('toiture')
    expect(metierDepuisSlug('dakwerken', 'fr')).toBeNull()
    expect(metierDepuisSlug('toiture', 'fr')).toBe('toiture')
  })
})

describe('VueMetier', () => {
  it('cache « Nos réalisations en … » quand une des 3 photos du métier n’est pas cochée pour le service', () => {
    render(
      <VueMetier
        images={IMAGES}
        coordonnees={COORDONNEES_PAR_DEFAUT}
        langue="fr"
        metier="toiture"
        photos={[p({ metier: 'toiture' }), p({ metier: 'toiture' }), p({ metier: 'toiture', surService: false })]}
      />,
    )
    expect(screen.queryByRole('heading', { name: /Nos réalisations en/ })).toBeNull()
  })

  it('explique le métier, montre ce qui est compris, ses photos et le rappel, sans questions fréquentes', () => {
    render(
      <VueMetier
        images={IMAGES}
        coordonnees={COORDONNEES_PAR_DEFAUT}
        langue="fr"
        metier="toiture"
        photos={[
          p({ metier: 'toiture', titre: { fr: 'Toit refait', nl: 'Dak' } }),
          p({ metier: 'toiture' }),
          p({ metier: 'toiture' }),
          p({ metier: 'carrelage' }),
        ]}
      />,
    )
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Toiture')
    expect(screen.getByText('Toit refait')).toBeVisible()
    expect(screen.getAllByRole('figure')).toHaveLength(3)
    expect(screen.getByRole('heading', { name: 'Nos réalisations en toiture' })).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Le service' }).parentElement).toHaveTextContent(
      metierParId('toiture').description.fr,
    )
    expect(screen.getByRole('heading', { name: 'Ce qui est compris' })).toBeVisible()
    expect(document.querySelectorAll('details')).toHaveLength(0)
    expect(screen.queryByRole('heading', { name: 'Questions fréquentes' })).toBeNull()
    expect(screen.getByRole('heading', { name: 'Être rappelé' })).toBeVisible()
  })

  it("montre en haut de page la photo choisie pour le métier, pas une réalisation", () => {
    const images = { ...IMAGES, toiture: { ...IMAGES.toiture, publicId: 'essai/betapro/site/x' } }
    const photos = [p({ metier: 'toiture', publicId: 'betapro/realisations/vraie' })]
    render(<VueMetier langue="fr" metier="toiture" photos={photos} images={images} coordonnees={COORDONNEES_PAR_DEFAUT} />)
    const haut = screen.getByRole('heading', { level: 1 }).closest('div[class*="hauteur-heros"]')!
    expect(haut.querySelector('img')!.getAttribute('src')).toContain('essai/betapro/site/x')
    expect(haut.querySelector('img')!.getAttribute('src')).not.toContain('vraie')
  })

  it('met la première phrase du service en avant, et ce qui est compris dans une liste nommée', () => {
    render(<VueMetier images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT} langue="fr" metier="toiture" photos={[]} />)
    const accroche = screen.getByText('La toiture protège toute la maison de la pluie, du vent et du froid.')
    expect(accroche.closest('p')).toHaveTextContent(metierParId('toiture').description.fr)
    const compris = screen.getByRole('list', { name: 'Ce qui est compris' })
    expect(within(compris).getAllByRole('listitem').map((li) => li.textContent)).toEqual(
      metierParId('toiture').compris.fr,
    )
  })

  it('coupe le texte du service après sa première phrase', () => {
    expect(premierePhrase('Une seule phrase.')).toEqual(['Une seule phrase.', ''])
    expect(premierePhrase('Het dak beschermt. Het huis blijft droog.')).toEqual([
      'Het dak beschermt.',
      'Het huis blijft droog.',
    ])
  })

  it("ouvre les photos des chantiers dans la visionneuse, comme les réalisations", async () => {
    const user = userEvent.setup()
    const photos = ['Toit refait', 'Gouttières', 'Lucarne'].map((t) => p({ metier: 'toiture', titre: { fr: t, nl: t } }))
    render(<VueMetier images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT} langue="fr" metier="toiture" photos={photos} />)
    await user.click(screen.getByRole('button', { name: 'Agrandir Gouttières' }))
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByRole('heading', { name: 'Gouttières' })).toBeVisible()
    expect(dialog).toHaveTextContent('2 / 3')
    await user.click(within(dialog).getByRole('button', { name: 'Photo suivante' }))
    expect(within(dialog).getByRole('heading', { name: 'Lucarne' })).toBeVisible()
  })

  it('cache la section des chantiers sous 3 photos du métier', () => {
    render(<VueMetier images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT} langue="fr" metier="toiture" photos={[p({ metier: 'toiture' }), p({ metier: 'toiture' })]} />)
    expect(screen.queryByRole('heading', { name: 'Nos réalisations en toiture' })).toBeNull()
    expect(screen.queryAllByRole('figure')).toHaveLength(0)
  })

  it('nomme les réalisations du métier de la page, en néerlandais aussi', () => {
    const photos = [p({ metier: 'electricite' }), p({ metier: 'electricite' }), p({ metier: 'electricite' })]
    render(<VueMetier images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT} langue="nl" metier="electricite" photos={photos} />)
    expect(screen.getByRole('heading', { name: 'Onze realisaties in elektriciteit' })).toBeVisible()
  })

  it("n'a pas de section photos quand le métier n'en a aucune", () => {
    render(<VueMetier images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT} langue="nl" metier="toiture" photos={[p({ metier: 'carrelage' })]} />)
    expect(screen.queryAllByRole('figure')).toHaveLength(0)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Dakwerken')
  })
})

describe('VueServices', () => {
  it('mène aux 8 pages métiers', () => {
    render(<VueServices images={IMAGES} langue="nl" />)
    const liens = screen.getAllByTestId('ligne-metier')
    expect(liens).toHaveLength(8)
    expect(liens[1]).toHaveAttribute('href', '/nl/diensten/dakwerken')
  })
})

describe('pages métiers', () => {
  it('sont générées pour les 8 métiers dans chaque langue', async () => {
    expect(await paramsFr()).toHaveLength(8)
    expect(await paramsNl()).toContainEqual({ metier: 'totaalrenovatie' })
  })

  it('centre sur téléphone les titres « Le service » et « Nos réalisations en … », pas la description', () => {
    const photos = [p({ metier: 'toiture' }), p({ metier: 'toiture' }), p({ metier: 'toiture' })]
    render(<VueMetier images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT} langue="fr" metier="toiture" photos={photos} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Le service' })).toHaveClass('text-center', 'md:text-left')
    expect(screen.getByRole('heading', { level: 2, name: /Nos réalisations en/ })).toHaveClass(
      'text-center',
      'md:text-left',
    )
    expect(screen.getByRole('heading', { level: 2, name: 'Le service' }).nextElementSibling).not.toHaveClass(
      'text-center',
    )
  })
})
