// @vitest-environment jsdom
import { COORDONNEES_PAR_DEFAUT } from '@/content/entreprise'
import { IMAGES } from '@/content/images'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PageIntrouvable } from '@/components/PageIntrouvable'
import { VueLegale } from './VueLegale'

describe('VueLegale', () => {
  it("affiche les mentions légales avec l'avertissement de relecture", () => {
    render(<VueLegale langue="fr" page="mentions" images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT} />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Mentions légales')
    expect(screen.getByText('Texte à faire relire avant la mise en ligne.')).toBeVisible()
    expect(screen.getByText(/BE0734\.976\.621/)).toBeVisible()
    expect(screen.getByText(/Netlify, Inc\./)).toBeVisible()
  })

  it('centre la colonne de texte, sans centrer le texte lui-même', () => {
    render(<VueLegale langue="fr" page="mentions" images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT} />)
    const colonne = screen.getByRole('heading', { level: 2, name: 'Hébergement' }).closest('section')!.parentElement!
    expect(colonne).toHaveClass('mx-auto', 'max-w-[760px]')
    expect(colonne).not.toHaveClass('text-center')
  })

  it('cite les sous-traitants et la durée de conservation en néerlandais', () => {
    render(<VueLegale langue="nl" page="confidentialite" images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT} />)
    expect(screen.getByText(/Cloudinary.*Brevo.*Cloudflare Turnstile/)).toBeVisible()
    expect(screen.getByText(/12 maanden/)).toBeVisible()
    expect(screen.getByText(/Gegevensbeschermingsautoriteit/)).toBeVisible()
  })
})

describe('PageIntrouvable', () => {
  it("renvoie vers l'accueil de chaque langue", () => {
    render(<PageIntrouvable />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Page introuvable.*Pagina niet gevonden/)
    expect(screen.getByRole('link', { name: "Retour à l'accueil" })).toHaveAttribute('href', '/fr')
    expect(screen.getByRole('link', { name: 'Naar de startpagina' })).toHaveAttribute('href', '/nl')
  })
})
