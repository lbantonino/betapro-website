// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { VueAPropos } from './VueAPropos'
import { VueContact } from './VueContact'

beforeEach(() => vi.stubEnv('CLOUDINARY_CLOUD_NAME', 'demo'))

describe('VueContact', () => {
  it('réunit le rappel complet, la place du devis et les coordonnées', () => {
    render(<VueContact langue="fr" />)
    expect(document.getElementById('rappel')).not.toBeNull()
    expect(document.getElementById('devis')).not.toBeNull()
    expect(screen.getByLabelText('Message')).toBeVisible()
    expect(screen.getByText('BE0734.976.621')).toBeVisible()
    expect(screen.getByRole('link', { name: '+32 477 49 24 22' })).toHaveAttribute('href', 'tel:+32477492422')
    expect(screen.getByRole('link', { name: 'betaprosrl@hotmail.com' })).toHaveAttribute('href', 'mailto:betaprosrl@hotmail.com')
    expect(screen.getByText('WhatsApp').closest('a')).toHaveAttribute('href', 'https://wa.me/32477492422')
    expect(screen.getByText('Molenstraat 23, 1700 Dilbeek')).toBeVisible()
  })

  it('affiche les horaires et l’itinéraire vers le siège', () => {
    render(<VueContact langue="fr" />)
    expect(screen.getByRole('link', { name: 'Itinéraire' })).toHaveAttribute(
      'href',
      'https://www.google.com/maps/dir/?api=1&destination=Molenstraat%2023%2C%201700%20Dilbeek%2C%20Belgique',
    )
    expect(screen.getByText('Horaires')).toBeVisible()
    expect(screen.getByText('Du lundi au vendredi, 07:00 à 16:30')).toBeVisible()
    expect(document.body.textContent).not.toContain('[')
  })
})

describe('VueAPropos', () => {
  it('décrit les 4 étapes et la zone', () => {
    render(<VueAPropos langue="nl" />)
    const etapes = screen.getAllByRole('listitem').map((li) => li.textContent)
    expect(etapes).toEqual(expect.arrayContaining([expect.stringContaining('De oplevering')]))
    expect(etapes.filter((e) => /Wij bellen u terug|Bezoek en offerte|De werf|De oplevering/.test(e ?? ''))).toHaveLength(4)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Over ons')
    expect(document.body.textContent).toContain('Salvatore leidt BetaPro sinds 2019.')
  })
})
