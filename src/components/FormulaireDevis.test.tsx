// @vitest-environment jsdom
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { COORDONNEES_PAR_DEFAUT } from '@/content/entreprise'
import { TEXTES } from '@/content/textes'
import type { Resultat } from '@/lib/demandes/traiter'
import type { SignatureEnvoi } from '@/lib/photos/types'
import { FormulaireDevis } from './FormulaireDevis'

const sig = (idDemande: string): SignatureEnvoi => ({
  cloudName: 'demo',
  apiKey: '123',
  timestamp: 1,
  signature: 'abc',
  dossier: `betapro/demandes/${idDemande}`,
  type: 'authenticated',
  formats: 'jpg,png',
  transformation: 'fl_force_strip',
})

const photo = (nom: string, taille = 1) => new File([new Uint8Array(taille)], nom, { type: 'image/jpeg' })

function monter() {
  const action = vi.fn<(p: Resultat | null, fd: FormData) => Promise<Resultat>>(async () => ({ etat: 'succes' }))
  const signer = vi.fn<(id: string, nombre: number, jeton: string) => Promise<SignatureEnvoi[]>>(async (id, nombre) =>
    Array.from({ length: nombre }, (_, i) => ({ ...sig(id), publicId: `nom-${i}` })),
  )
  const televerser = vi.fn(async (f: File, s: SignatureEnvoi) => `${s.dossier}/${f.name.replace('.jpg', '')}`)
  render(<FormulaireDevis langue="fr" coordonnees={COORDONNEES_PAR_DEFAUT} action={action} signer={signer} televerser={televerser} />)
  return { action, signer, televerser }
}

async function remplir(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Nom'), 'Jean')
  await user.type(screen.getByLabelText('Téléphone'), '0470 12 34 56')
  await user.type(screen.getByLabelText('E-mail'), 'jean@exemple.be')
  await user.type(screen.getByLabelText('Commune du chantier'), 'Dilbeek')
  await user.click(screen.getByRole('checkbox', { name: 'Toiture' }))
  await user.type(screen.getByLabelText('Description du projet'), 'Refaire le toit')
}

const envoyer = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole('button', { name: 'Demander un devis' }))

/* Un anti-robot fidèle au vrai : chaque jeton ne sert qu'une fois, et le
   suivant n'arrive qu'après une remise à zéro, un instant plus tard. */
function vraiAntiRobot() {
  let champ: HTMLInputElement
  let numero = 1
  vi.spyOn(window.turnstile!, 'render').mockImplementation((el) => {
    champ = document.createElement('input')
    champ.type = 'hidden'
    champ.name = 'cf-turnstile-response'
    champ.value = `jeton-${numero}`
    el.appendChild(champ)
    return 'widget'
  })
  return vi.spyOn(window.turnstile!, 'reset').mockImplementation(() => {
    champ.value = ''
    setTimeout(() => (champ.value = `jeton-${++numero}`), 150)
  })
}

afterEach(() => vi.restoreAllMocks())

describe('FormulaireDevis', () => {
  it('refuse une photo trop lourde et plus de 5 photos', async () => {
    const user = userEvent.setup()
    monter()
    const champ = screen.getByLabelText('Photos (facultatif)')
    await user.upload(champ, photo('gros.jpg', 10 * 1024 * 1024 + 1))
    expect(screen.getByText(TEXTES.fr.erreurs.photo_trop_lourde)).toBeVisible()
    expect(screen.queryByText('gros.jpg')).toBeNull()
    await user.upload(
      champ,
      Array.from({ length: 6 }, (_, i) => photo(`${i}.jpg`)),
    )
    expect(screen.getByText(TEXTES.fr.erreurs.trop_de_photos)).toBeVisible()
    expect(screen.getAllByRole('button', { name: /^Retirer/ })).toHaveLength(5)
    await user.click(screen.getByRole('button', { name: 'Retirer 0.jpg' }))
    expect(screen.getAllByRole('button', { name: /^Retirer/ })).toHaveLength(4)
  })

  it('demande une signature par photo, puis envoie leurs identifiants', async () => {
    const user = userEvent.setup()
    const { action, signer, televerser } = monter()
    await remplir(user)
    await user.upload(screen.getByLabelText('Photos (facultatif)'), [photo('a.jpg'), photo('b.jpg')])
    await envoyer(user)
    await waitFor(() => expect(action).toHaveBeenCalledTimes(1))
    expect(signer).toHaveBeenCalledTimes(1)
    expect(televerser.mock.calls.map(([f, s]) => [f.name, s.publicId])).toEqual([
      ['a.jpg', 'nom-0'],
      ['b.jpg', 'nom-1'],
    ])
    const fd = action.mock.calls[0][1]
    const id = String(fd.get('id'))
    expect(id).toMatch(/^[0-9a-f-]{36}$/)
    expect(signer).toHaveBeenCalledWith(id, 2, 'jeton-de-test')
    expect(fd.getAll('photos')).toEqual([`betapro/demandes/${id}/a`, `betapro/demandes/${id}/b`])
    expect(fd.getAll('travaux')).toEqual(['toiture'])
    expect(fd.get('commune')).toBe('Dilbeek')
    expect(fd.get('site_web')).toBe('')
    expect(await screen.findByRole('status')).toHaveTextContent(TEXTES.fr.devis.succesTitre)
  })

  it("garde le formulaire quand une photo n'a pas pu être envoyée", async () => {
    const user = userEvent.setup()
    const { action, signer, televerser } = monter()
    televerser.mockResolvedValueOnce('betapro/demandes/x/a').mockRejectedValueOnce(new Error('réseau'))
    await remplir(user)
    await user.upload(screen.getByLabelText('Photos (facultatif)'), [photo('a.jpg'), photo('b.jpg')])
    await envoyer(user)
    expect(action).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent(TEXTES.fr.erreurs.envoi_photo_echoue)
    expect(screen.getByLabelText('Nom')).toHaveValue('Jean')
    expect(screen.getByRole('checkbox', { name: 'Toiture' })).toBeChecked()
    await envoyer(user)
    await waitFor(() => expect(action).toHaveBeenCalledTimes(1))
    /* Seule la photo qui manque repart, avec une nouvelle signature. */
    expect(signer.mock.calls.map(([, nombre]) => nombre)).toEqual([2, 1])
    expect(televerser.mock.calls.map(([f]) => f.name)).toEqual(['a.jpg', 'b.jpg', 'b.jpg'])
  })

  it('donne un jeton anti-robot pour les photos, puis un autre pour la demande', async () => {
    const user = userEvent.setup()
    const remise = vraiAntiRobot()
    const { action, signer } = monter()
    await remplir(user)
    await user.upload(screen.getByLabelText('Photos (facultatif)'), photo('a.jpg'))
    await envoyer(user)
    expect(await screen.findByRole('status')).toBeVisible()
    expect(signer.mock.calls.map(([, , jeton]) => jeton)).toEqual(['jeton-1'])
    expect(remise).toHaveBeenCalledTimes(1)
    expect(action.mock.calls[0][1].getAll('cf-turnstile-response')).toEqual(['jeton-2'])
  })

  it('sans photo, un seul jeton suffit', async () => {
    const user = userEvent.setup()
    const remise = vraiAntiRobot()
    const { action, signer } = monter()
    await remplir(user)
    await envoyer(user)
    expect(await screen.findByRole('status')).toBeVisible()
    expect(signer).not.toHaveBeenCalled()
    expect(remise).not.toHaveBeenCalled()
    expect(action.mock.calls[0][1].getAll('cf-turnstile-response')).toEqual(['jeton-1'])
  })

  it('après une photo refusée, le nouvel essai repart avec un jeton neuf', async () => {
    const user = userEvent.setup()
    vraiAntiRobot()
    const { action, signer } = monter()
    signer.mockRejectedValueOnce(new Error('anti_spam'))
    await remplir(user)
    await user.upload(screen.getByLabelText('Photos (facultatif)'), photo('a.jpg'))
    await envoyer(user)
    expect(screen.getByRole('alert')).toHaveTextContent(TEXTES.fr.erreurs.envoi_photo_echoue)
    await envoyer(user)
    expect(await screen.findByRole('status')).toBeVisible()
    expect(signer.mock.calls.map(([, , jeton]) => jeton)).toEqual(['jeton-1', 'jeton-2'])
    expect(action.mock.calls[0][1].getAll('cf-turnstile-response')).toEqual(['jeton-3'])
  })

  it("montre l'erreur du serveur sur les types de travaux", async () => {
    const user = userEvent.setup()
    const { action } = monter()
    action.mockResolvedValueOnce({ etat: 'erreurs', erreurs: { travaux: 'requis' } })
    await envoyer(user)
    await act(async () => undefined)
    expect(screen.getByRole('group', { name: 'Types de travaux' })).toHaveAttribute('aria-describedby')
    expect(screen.getByText(TEXTES.fr.erreurs.requis)).toBeVisible()
  })

  it("garde la saisie et affiche une erreur technique quand l'envoi plante", async () => {
    const user = userEvent.setup()
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const { action } = monter()
    action.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    await remplir(user)
    await envoyer(user)
    expect(await screen.findByRole('alert')).toHaveTextContent(TEXTES.fr.erreurs.erreur_technique)
    expect(screen.getByLabelText('Commune du chantier')).toHaveValue('Dilbeek')
    vi.mocked(console.error).mockRestore()
  })
})
