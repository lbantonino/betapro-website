// @vitest-environment jsdom
import { COORDONNEES_PAR_DEFAUT } from '@/content/entreprise'
import { IMAGES } from '@/content/images'
import { render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { VueContact } from './VueContact'

beforeEach(() => vi.stubEnv('CLOUDINARY_CLOUD_NAME', 'demo'))

describe('VueContact', () => {
  it('réunit le rappel complet, la place du devis et les coordonnées', () => {
    render(<VueContact langue="fr" images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT} />)
    expect(document.getElementById('rappel')).not.toBeNull()
    expect(document.getElementById('devis')).not.toBeNull()
    expect(screen.getByLabelText('Message')).toBeVisible()
    const coordonnees = within(screen.getByRole('complementary', { name: 'Nos coordonnées' }))
    expect(coordonnees.getByText('BE0734.976.621')).toBeVisible()
    expect(coordonnees.getByRole('link', { name: '+32 477 49 24 22' })).toHaveAttribute('href', 'tel:+32477492422')
    expect(coordonnees.getByRole('link', { name: 'betaprosrl@hotmail.com' })).toHaveAttribute(
      'href',
      'mailto:betaprosrl@hotmail.com',
    )
    expect(coordonnees.getByText('WhatsApp').closest('a')).toHaveAttribute('href', 'https://wa.me/32477492422')
    expect(coordonnees.getByText('Molenstraat 23, 1700 Dilbeek')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Être rappelé' })).toHaveAttribute('href', '#rappel')
    expect(screen.getByRole('link', { name: 'Demander un devis' })).toHaveAttribute('href', '#devis')
  })

  it('garde les coordonnées sur une seule colonne, la carte ne dépassant pas 420 px', () => {
    render(<VueContact langue="fr" images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT} />)
    const liste = screen.getByRole('complementary', { name: 'Nos coordonnées' }).querySelector('dl')!
    expect(liste.className).not.toMatch(/grid-cols-2/)
  })

  it('affiche les horaires et l’itinéraire vers le siège', () => {
    render(<VueContact langue="fr" images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT} />)
    expect(screen.getByRole('link', { name: 'Itinéraire' })).toHaveAttribute(
      'href',
      'https://www.google.com/maps/dir/?api=1&destination=Molenstraat%2023%2C%201700%20Dilbeek%2C%20Belgique',
    )
    expect(screen.getByText('Horaires')).toBeVisible()
    expect(screen.getByText('Du lundi au vendredi, 07:00 à 16:30')).toBeVisible()
    expect(document.body.textContent).not.toContain('[')
  })

  it('sans WhatsApp, aucun bouton WhatsApp', () => {
    render(<VueContact langue="fr" images={IMAGES} coordonnees={{ ...COORDONNEES_PAR_DEFAUT, whatsappE164: null }} />)
    expect(screen.queryByText('WhatsApp')).toBeNull()
  })

  it('sans e-mail, la ligne E-mail disparaît', () => {
    render(<VueContact langue="fr" images={IMAGES} coordonnees={{ ...COORDONNEES_PAR_DEFAUT, email: '' }} />)
    const coordonnees = within(screen.getByRole('complementary', { name: 'Nos coordonnées' }))
    expect(coordonnees.queryByText('E-mail')).toBeNull()
    expect(document.querySelector('a[href^="mailto:"]')).toBeNull()
  })
})
