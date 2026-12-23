// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ouEst, retourVers } from '@/lib/admin/ecrans'
import type { ChoixPhoto } from '@/lib/photosSite/choix'
import { FichePhotoSite, type ActionsFichePhoto } from './FichePhotoSite'

const refresh = vi.fn()
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }))

const actions = (): ActionsFichePhoto => ({
  revenir: vi.fn(async () => ({ etat: 'ok' as const })),
  texteAlt: vi.fn(async () => ({ etat: 'ok' as const })),
})

const choix = (avant: ChoixPhoto['avant']): ChoixPhoto => ({
  publicId: 'essai/betapro/site/nouveau',
  position: '40% 60%',
  alt: { fr: 'Maison neuve', nl: 'Nieuwbouw' },
  altNlAVerifier: false,
  remplaceeLe: '2026-12-17T10:00:00.000Z',
  avant,
  aEffacer: [],
})

const ACCUEIL = retourVers('accueil', 'menu')

/* Une date fixe : la photo d'avant ne se garde que 30 jours. */
beforeEach(() => vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-20T10:00:00Z') }))
afterEach(() => vi.useRealTimers())

describe('FichePhotoSite', () => {
  it('sans choix : photo de démo, aucun retour en arrière, deux liens pour changer la photo', () => {
    render(<FichePhotoSite retour={ACCUEIL} cle="heros" choix={null} actions={actions()} />)
    expect(screen.getByText('Photo de démo')).toBeVisible()
    expect(screen.queryByRole('button', { name: "Revenir à la photo d'avant" })).toBeNull()
    expect(screen.getByRole('link', { name: 'Envoyer une nouvelle photo' })).toHaveAttribute('href', '/admin/photos/heros/remplacer?retour=accueil')
    expect(screen.getByRole('link', { name: 'Choisir parmi mes photos' })).toHaveAttribute(
      'href',
      '/admin/photos/heros/remplacer?depuis=mes-photos&retour=accueil',
    )
  })

  it('ouverte depuis la page Toiture : retour vers elle, liens qui le gardent, endroits de la photo', () => {
    render(<FichePhotoSite retour={retourVers('services/toiture', 'accueil')} cle="toiture" choix={null} actions={actions()} />)
    expect(screen.getByRole('link', { name: 'Toiture' })).toHaveAttribute('href', '/admin/site/services/toiture')
    expect(screen.getByRole('link', { name: 'Envoyer une nouvelle photo' })).toHaveAttribute(
      'href',
      '/admin/photos/toiture/remplacer?retour=services/toiture',
    )
    expect(screen.getByRole('link', { name: 'Choisir parmi mes photos' })).toHaveAttribute(
      'href',
      '/admin/photos/toiture/remplacer?depuis=mes-photos&retour=services/toiture',
    )
    expect(screen.getByText(ouEst('toiture'))).toBeVisible()
  })

  it('un choix sans photo d’avant : pas de « Revenir »', () => {
    render(<FichePhotoSite retour={ACCUEIL} cle="heros" choix={choix(null)} actions={actions()} />)
    expect(screen.getByText('Votre photo, remplacée le 17/12')).toBeVisible()
    expect(screen.queryByRole('button', { name: "Revenir à la photo d'avant" })).toBeNull()
  })

  it('« Revenir à la photo d’avant » seulement quand elle existe, et la date de garde', async () => {
    const user = userEvent.setup()
    const a = actions()
    render(
      <FichePhotoSite
        retour={ACCUEIL}
        cle="heros"
        choix={choix({ publicId: 'betapro/site/maison-contemporaine', alt: { fr: 'a', nl: 'a' }, remplaceeLe: '2026-12-17T10:00:00.000Z' })}
        actions={a}
      />,
    )
    expect(screen.getByText("Gardée jusqu'au 16 janvier")).toBeVisible()
    await user.click(screen.getByRole('button', { name: "Revenir à la photo d'avant" }))
    expect(a.revenir).toHaveBeenCalledWith('heros')
    expect(refresh).toHaveBeenCalled()
  })

  it('enregistre le texte et dit « session expirée » sans perdre la saisie', async () => {
    const user = userEvent.setup()
    const a = actions()
    a.texteAlt = vi.fn(async () => ({ etat: 'session_expiree' as const }))
    render(<FichePhotoSite retour={ACCUEIL} cle="heros" choix={choix(null)} actions={a} />)
    await user.clear(screen.getByLabelText('En français'))
    await user.type(screen.getByLabelText('En français'), 'Autre phrase')
    await user.click(screen.getByRole('button', { name: 'Enregistrer le texte' }))
    expect(a.texteAlt).toHaveBeenCalledWith('heros', { altFr: 'Autre phrase', altNl: 'Nieuwbouw' })
    expect(await screen.findByText(/Votre session a expiré\./)).toBeVisible()
    expect(screen.getByLabelText('En français')).toHaveValue('Autre phrase')
  })

  it('plus de « Revenir » passé 30 jours : le serveur le refuserait', () => {
    vi.setSystemTime(new Date('2027-01-16T10:00:00Z'))
    render(
      <FichePhotoSite
        retour={ACCUEIL}
        cle="heros"
        choix={choix({ publicId: 'betapro/site/maison-contemporaine', alt: { fr: 'a', nl: 'a' }, remplaceeLe: '2026-12-17T10:00:00.000Z' })}
        actions={actions()}
      />,
    )
    expect(screen.queryByRole('button', { name: "Revenir à la photo d'avant" })).toBeNull()
  })
})
