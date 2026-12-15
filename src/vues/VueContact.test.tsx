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
    expect(screen.getByText('Itinéraire').closest('a')).not.toHaveAttribute('href')
    expect(screen.getByText('WhatsApp').closest('a')).not.toHaveAttribute('href')
  })
})

describe('VueAPropos', () => {
  it('décrit les 4 étapes et la zone', () => {
    render(<VueAPropos langue="nl" />)
    const etapes = screen.getAllByRole('listitem').map((li) => li.textContent)
    expect(etapes).toEqual(expect.arrayContaining([expect.stringContaining('De oplevering')]))
    expect(etapes.filter((e) => /Wij bellen u terug|Bezoek en offerte|De werf|De oplevering/.test(e ?? ''))).toHaveLength(4)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Over ons')
  })
})
