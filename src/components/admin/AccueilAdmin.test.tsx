// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AccueilAdmin, type AccueilAdminProps } from './AccueilAdmin'

const refresh = vi.fn()
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }))

function props(sur: Partial<AccueilAdminProps> = {}): AccueilAdminProps {
  return {
    prenom: 'Salvatore',
    role: 'client',
    prenomClient: 'Salvatore',
    expireLe: '2027-01-17T10:00:00.000Z',
    galerie: { nb: 12, surLeSite: 9, vignettes: ['https://x/1.jpg', 'https://x/2.jpg', 'https://x/3.jpg'] },
    vignettesSite: { accueil: ['https://x/a.jpg'], services: ['https://x/b.jpg'], contact: ['https://x/c.jpg'] },
    nbCorbeille: 0,
    clientBloqueDepuis: null,
    actions: {
      deconnecter: vi.fn(async () => {}),
      couperTout: vi.fn(async () => ({ etat: 'erreur_technique' as const })),
      rouvrir: vi.fn(async () => ({ etat: 'ok' as const })),
    },
    ...sur,
  }
}

describe('AccueilAdmin', () => {
  it('salue la personne, dit jusqu’à quand elle est connectée et mène aux pages du site, dans l’ordre', () => {
    render(<AccueilAdmin {...props()} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Bonjour Salvatore' })).toBeInTheDocument()
    /* Le CSS ne montre que l'un des deux mots, selon l'écran. */
    expect(screen.getByText(/^Connecté sur/).textContent).toBe("Connecté sur ce téléphonecet ordinateur jusqu'au 17 janvier 2027.")
    const liens = within(screen.getByRole('navigation', { name: "Menu de l'admin" })).getAllByRole('link')
    expect(liens.map((a) => a.getAttribute('href'))).toEqual([
      '/admin/ajouter',
      '/admin/site/accueil',
      '/admin/site/services',
      '/admin/site/realisations',
      '/admin/site/contact',
      '/admin/coordonnees',
    ])
    expect(liens[0]).toHaveTextContent('Ajouter des réalisations')
    expect(liens[1]).toHaveTextContent('Accueil13 photos')
    expect(liens[2]).toHaveTextContent('Services8 services')
    expect(liens[3]).toHaveTextContent('Réalisations12 photos, 9 sur le site')
    expect(liens[4]).toHaveTextContent('Contact2 photos')
    expect(screen.queryByRole('link', { name: /Mes réalisations/ })).toBeNull()
    expect(screen.queryByRole('link', { name: /Photos du site/ })).toBeNull()
  })

  it('« Corbeille (n) » seulement s’il y a des photos à la corbeille', () => {
    const { unmount } = render(<AccueilAdmin {...props({ nbCorbeille: 2 })} />)
    expect(screen.getByRole('link', { name: 'Corbeille (2)' })).toHaveAttribute('href', '/admin/corbeille')
    unmount()
    render(<AccueilAdmin {...props()} />)
    expect(screen.queryByRole('link', { name: /Corbeille/ })).toBeNull()
  })

  it('propose « Mes coordonnées », avec son sous-titre, vers /admin/coordonnees', () => {
    render(<AccueilAdmin {...props()} />)
    const carte = screen.getByRole('link', { name: /Mes coordonnées/ })
    expect(carte).toHaveAttribute('href', '/admin/coordonnees')
    expect(carte).toHaveTextContent('Téléphone, e-mail, adresse, horaires')
  })

  it('n’annonce aucun blocage au client, même si son accès est bloqué', () => {
    render(<AccueilAdmin {...props({ clientBloqueDepuis: '2026-12-18T13:32:00.000Z' })} />)
    expect(screen.queryByText(/est bloqué/)).toBeNull()
    expect(screen.queryByRole('button', { name: /Rouvrir/ })).toBeNull()
  })

  it('ne dit rien au développeur quand rien n’est bloqué', () => {
    render(<AccueilAdmin {...props({ prenom: 'Antonino', role: 'developpeur' })} />)
    expect(screen.queryByText(/est bloqué/)).toBeNull()
    expect(screen.queryByRole('button', { name: /Rouvrir/ })).toBeNull()
  })

  it('montre au développeur le blocage, depuis quand, et rouvre l’accès', async () => {
    const user = userEvent.setup()
    const p = props({ prenom: 'Antonino', role: 'developpeur', clientBloqueDepuis: '2026-12-18T13:32:00.000Z' })
    render(<AccueilAdmin {...p} />)
    expect(screen.getByRole('heading', { name: "L'accès de Salvatore est bloqué" })).toBeInTheDocument()
    expect(screen.getByText(/Depuis le 18\/12 à 14 h 32/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: "Rouvrir l'accès de Salvatore" }))
    await waitFor(() => expect(refresh).toHaveBeenCalled())
    expect(p.actions.rouvrir).toHaveBeenCalledTimes(1)
  })

  it('dit que la session a expiré quand la réouverture le répond', async () => {
    const user = userEvent.setup()
    const p = props({ role: 'developpeur', clientBloqueDepuis: '2026-12-18T13:32:00.000Z' })
    p.actions.rouvrir = vi.fn(async () => ({ etat: 'session_expiree' as const }))
    render(<AccueilAdmin {...p} />)
    await user.click(screen.getByRole('button', { name: /Rouvrir/ }))
    expect(await screen.findByText(/Votre session a expiré/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Reconnectez-vous.' })).toHaveAttribute('href', '/admin/connexion')
  })

  it('l’aide sous « Déconnecter tous les appareils » dépend du rôle', () => {
    const { unmount } = render(<AccueilAdmin {...props()} />)
    expect(
      screen.getByText('Téléphone perdu ou volé ? Coupe l’accès partout. Antonino vous le rouvrira.'),
    ).toBeInTheDocument()
    unmount()
    render(<AccueilAdmin {...props({ prenom: 'Antonino', role: 'developpeur' })} />)
    expect(
      screen.getByText('Coupe toutes les sessions et bloque les liens de Salvatore. Vous gardez votre accès.'),
    ).toBeInTheDocument()
  })

  it('désactive « Déconnecter tous les appareils » pendant l’envoi et signale une erreur', async () => {
    const user = userEvent.setup()
    const p = props()
    let finir!: () => void
    p.actions.couperTout = vi.fn(
      () => new Promise<{ etat: 'erreur_technique' }>((r) => (finir = () => r({ etat: 'erreur_technique' }))),
    )
    render(<AccueilAdmin {...p} />)
    const bouton = screen.getByRole('button', { name: 'Déconnecter tous les appareils' })
    await user.click(bouton)
    await waitFor(() => expect(bouton).toBeDisabled())
    finir()
    expect(await screen.findByText(/Un problème est survenu/)).toBeInTheDocument()
    expect(p.actions.couperTout).toHaveBeenCalledTimes(1)
  })

  it('« Se déconnecter » appelle l’action de déconnexion', async () => {
    const user = userEvent.setup()
    const p = props()
    render(<AccueilAdmin {...p} />)
    await user.click(screen.getByRole('button', { name: 'Se déconnecter' }))
    expect(p.actions.deconnecter).toHaveBeenCalledTimes(1)
  })

  it('reste utilisable quand les photos ne se chargent pas : pas de faux 0, menu et déconnexion présents', () => {
    render(<AccueilAdmin {...props({ galerie: null, vignettesSite: null })} />)
    expect(screen.getAllByText('Impossible de charger les photos pour l’instant.')).toHaveLength(4)
    expect(screen.queryByText(/photos?, /)).toBeNull()
    expect(screen.getByRole('link', { name: /Ajouter des réalisations/ })).toHaveAttribute('href', '/admin/ajouter')
    expect(screen.getByRole('link', { name: /^Réalisations/ })).toHaveAttribute('href', '/admin/site/realisations')
    expect(screen.getByRole('button', { name: 'Se déconnecter' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Déconnecter tous les appareils' })).toBeInTheDocument()
  })
})
