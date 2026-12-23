// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { FormulaireConnexion, type ResultatConnexion } from './FormulaireConnexion'

const MESSAGE_UNIQUE =
  'Si cette adresse est autorisée, un lien vient de partir. Regardez aussi dans les courriers indésirables.'

function action(resultat: ResultatConnexion) {
  return vi.fn<(p: ResultatConnexion | null, fd: FormData) => Promise<ResultatConnexion>>(async () => resultat)
}

async function envoyer(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Votre adresse e-mail'), 'Betaprosrl@Hotmail.com')
  await user.click(screen.getByRole('button', { name: 'Recevoir mon lien' }))
}

describe('FormulaireConnexion', () => {
  it("envoie l'adresse et le jeton anti-spam", async () => {
    const user = userEvent.setup()
    const a = action({ etat: 'message' })
    render(<FormulaireConnexion action={a} />)
    await envoyer(user)
    const fd = a.mock.calls[0][1]
    expect(fd.get('email')).toBe('Betaprosrl@Hotmail.com')
    expect(fd.get('cf-turnstile-response')).toBe('jeton-de-test')
  })

  it('affiche le message unique puis revient au formulaire avec « Changer d’adresse »', async () => {
    const user = userEvent.setup()
    render(<FormulaireConnexion action={action({ etat: 'message' })} />)
    await envoyer(user)
    expect(await screen.findByText(MESSAGE_UNIQUE)).toBeVisible()
    expect(screen.queryByLabelText('Votre adresse e-mail')).toBeNull()

    await user.click(screen.getByRole('button', { name: "Changer d'adresse" }))
    expect(screen.getByLabelText('Votre adresse e-mail')).toBeVisible()
    expect(screen.queryByText(MESSAGE_UNIQUE)).toBeNull()
  })

  it('dit « Trop d’essais » quand la limite est atteinte', async () => {
    const user = userEvent.setup()
    render(<FormulaireConnexion action={action({ etat: 'trop_de_demandes' })} />)
    await envoyer(user)
    expect(await screen.findByRole('alert')).toHaveTextContent('Trop d’essais. Réessayez dans une heure.')
    expect(screen.getByLabelText('Votre adresse e-mail')).toHaveValue('Betaprosrl@Hotmail.com')
  })

  it("garde la saisie et affiche une erreur quand l'envoi plante", async () => {
    const user = userEvent.setup()
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const a = vi.fn<(p: ResultatConnexion | null, fd: FormData) => Promise<ResultatConnexion>>(async () => {
      throw new TypeError('Failed to fetch')
    })
    render(<FormulaireConnexion action={a} />)
    await envoyer(user)
    expect(await screen.findByRole('alert')).toHaveTextContent('Un problème est survenu')
    expect(screen.getByLabelText('Votre adresse e-mail')).toHaveValue('Betaprosrl@Hotmail.com')
    vi.mocked(console.error).mockRestore()
  })
})
