// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { RangeeGlissable } from './RangeeGlissable'

function rangee() {
  render(
    <RangeeGlissable titre="Nos 8 métiers" indice="Glissez">
      <ul data-testid="rangee">
        <li>Toiture</li>
        <li>Carrelage</li>
      </ul>
    </RangeeGlissable>,
  )
  return screen.getByTestId('rangee')
}

/* jsdom ne calcule aucune largeur : on donne à la rangée celles d'un
   téléphone, 390 px visibles sur 1170 px à faire défiler. */
function largeurs(element: HTMLElement, scrollLeft: number) {
  Object.defineProperty(element, 'clientWidth', { configurable: true, value: 390 })
  Object.defineProperty(element, 'scrollWidth', { configurable: true, value: 1170 })
  Object.defineProperty(element, 'scrollLeft', { configurable: true, value: scrollLeft })
}

describe('RangeeGlissable', () => {
  it('annonce la rangée et invite à glisser du doigt', () => {
    rangee()
    expect(screen.getByText('Nos 8 métiers')).toBeVisible()
    expect(screen.getByText('Glissez')).toBeVisible()
  })

  it('fait avancer la barre rouge quand on glisse la rangée', () => {
    const liste = rangee()
    const barre = screen.getByTestId('progression')
    largeurs(liste, 0)
    fireEvent.scroll(liste)
    expect(barre.style.width).toBe('33.33%')
    expect(barre.style.transform).toBe('translateX(0%)')
    largeurs(liste, 780)
    fireEvent.scroll(liste)
    expect(barre.style.transform).toBe('translateX(200%)')
  })
})
