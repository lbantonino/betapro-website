// @vitest-environment jsdom
import { createEvent, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CleImage } from '@/content/images'
import { retourVers } from '@/lib/admin/ecrans'
import type { SignatureEnvoi } from '@/lib/photos/types'
import { FormulaireRemplacement, type Envoi, type PhotoChoisissable } from './FormulaireRemplacement'

const SIGNATURE: SignatureEnvoi = {
  cloudName: 'demo',
  apiKey: '123',
  timestamp: 1,
  signature: 'abc',
  dossier: 'essai/betapro/site',
  type: 'upload',
  formats: 'jpg',
  transformation: 'fl_force_strip',
}

function faux(surcharge: Partial<Envoi> = {}) {
  return {
    signer: vi.fn<Envoi['signer']>(async () => SIGNATURE),
    preparer: vi.fn<Envoi['preparer']>(async () => ({ etat: 'pret', envoi: new Blob(['x']), largeurOrigine: 2400 })),
    televerser: vi.fn<Envoi['televerser']>(async () => 'essai/betapro/site/nouvelle'),
    remplacer: vi.fn<Envoi['remplacer']>(async () => ({ etat: 'ok' })),
    ...surcharge,
  }
}

function rendre(envoyer: Envoi, cle: CleImage = 'heros', traductionEpuisee = false, mesPhotos: PhotoChoisissable[] = [], ouvrirMesPhotos = false) {
  return render(
    <FormulaireRemplacement
      retour={retourVers('accueil', 'menu')}
      cle={cle}
      traductionEpuisee={traductionEpuisee}
      envoyer={envoyer}
      mesPhotos={mesPhotos}
      ouvrirMesPhotos={ouvrirMesPhotos}
    />,
  )
}

async function choisir(user: ReturnType<typeof userEvent.setup>) {
  await user.upload(screen.getByLabelText('Choisir dans la galerie'), new File(['x'], 'a.jpg', { type: 'image/jpeg' }))
}

/* jsdom ne fait pas de mise en page : la zone de la photo mesure 200 × 100. */
function mesurerZone() {
  const zone = screen.getByTestId('zone-point')
  vi.spyOn(zone, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 200, height: 100 } as DOMRect)
  return zone
}

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => 'blob:apercu')
  URL.revokeObjectURL = vi.fn()
})
afterEach(() => vi.restoreAllMocks())

function deposer(...fichiers: File[]) {
  const e = createEvent.drop(document.body, { dataTransfer: { files: fichiers, types: ['Files'] } })
  fireEvent(document.body, e)
  return e
}

describe('FormulaireRemplacement, par glisser-déposer', () => {
  it('prend la première photo lâchée sur la page', async () => {
    const envoyer = faux()
    rendre(envoyer)
    const a = new File(['x'], 'a.jpg', { type: 'image/jpeg' })
    deposer(new File(['x'], 'note.txt', { type: 'text/plain' }), a, new File(['x'], 'b.jpg', { type: 'image/jpeg' }))
    expect(await screen.findByRole('button', { name: 'Point important' })).toBeVisible()
    expect(envoyer.preparer).toHaveBeenCalledTimes(1)
    expect(envoyer.preparer).toHaveBeenCalledWith(a)
  })

  it('un fichier qui n’est pas une photo ne s’ouvre pas à la place de l’admin, et le message vient à l’écran, à chaque fois', () => {
    const vus: Element[] = []
    Element.prototype.scrollIntoView = function (this: Element) {
      vus.push(this)
    }
    rendre(faux())
    const pdf = () => new File(['x'], 'devis.pdf', { type: 'application/pdf' })
    expect(deposer(pdf()).defaultPrevented).toBe(true)
    expect(screen.getByRole('alert')).toHaveTextContent('Ce fichier n’est pas une photo.')
    expect(vus).toEqual([screen.getByRole('alert')])
    deposer(pdf())
    expect(vus).toHaveLength(2)
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView')
  })

  /* Une photo lourde met une seconde à être prête : pendant ce temps, l'écran montre encore la précédente. */
  it('une autre photo lâchée puis « Enregistrer » aussitôt : c’est la photo montrée à la fin qui part, jamais la précédente', async () => {
    const user = userEvent.setup()
    const seconde = new Blob(['seconde'])
    let finir: () => void = () => {}
    const preparer = vi
      .fn<Envoi['preparer']>()
      .mockResolvedValueOnce({ etat: 'pret', envoi: new Blob(['premiere']), largeurOrigine: 2400 })
      .mockImplementationOnce(() => new Promise((r) => (finir = () => r({ etat: 'pret', envoi: seconde, largeurOrigine: 2400 }))))
    const envoyer = faux({ preparer })
    rendre(envoyer)
    await choisir(user)
    await user.type(await screen.findByLabelText('En une phrase'), 'Maison')
    const bouton = screen.getByRole('button', { name: 'Enregistrer' })

    deposer(new File(['y'], 'b.jpg', { type: 'image/jpeg' }))
    await waitFor(() => expect(bouton).toBeDisabled())
    await user.click(bouton)
    expect(envoyer.signer).not.toHaveBeenCalled()

    finir()
    await waitFor(() => expect(bouton).toBeEnabled())
    await user.click(bouton)
    await screen.findByText("Enregistré. Sur le site en moins d'une minute.")
    expect(envoyer.televerser).toHaveBeenCalledTimes(1)
    expect(envoyer.televerser).toHaveBeenCalledWith(seconde, SIGNATURE)
  })

  it('l’autre photo est illisible : celle qui est montrée reste enregistrable, même prise dans « mes photos »', async () => {
    const user = userEvent.setup()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const envoyer = faux({ preparer: vi.fn<Envoi['preparer']>().mockRejectedValueOnce(new Error('illisible')) })
    const cuisine = { publicId: 'essai/betapro/realisations/cuisine', largeur: 2400, hauteur: 1600, titreFr: 'Cuisine ouverte', titreNl: 'Open keuken', demo: false }
    rendre(envoyer, 'heros', false, [cuisine], true)
    await user.click(screen.getByRole('button', { name: /Cuisine ouverte/ }))
    deposer(new File(['y'], 'b.heic'))
    expect(await screen.findByText('Un problème est survenu. Réessayez dans un instant.')).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))
    await screen.findByText("Enregistré. Sur le site en moins d'une minute.")
    expect(envoyer.remplacer).toHaveBeenCalledWith('heros', expect.objectContaining({ publicId: cuisine.publicId }))
  })
})

describe('FormulaireRemplacement', () => {
  it('« Annuler » ramène à la fiche, en gardant la page d’origine', () => {
    rendre(faux())
    expect(screen.getByRole('link', { name: 'Annuler' })).toHaveAttribute('href', '/admin/photos/heros?retour=accueil')
  })

  it('avant le choix d’une photo, seule l’étape 1 est visible', () => {
    rendre(faux())
    expect(screen.getByRole('heading', { name: /Choisissez une photo/ })).toBeVisible()
    expect(screen.queryByRole('heading', { name: /le point important/ })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Enregistrer' })).toBeNull()
  })

  it('toucher la photo place le repère et recadre les deux aperçus', async () => {
    const user = userEvent.setup()
    rendre(faux())
    await choisir(user)
    const repere = await screen.findByRole('button', { name: 'Point important' })
    expect(screen.getByTestId('apercu-telephone')).toHaveStyle({ objectPosition: '50% 50%' })

    fireEvent.click(mesurerZone(), { clientX: 92, clientY: 52 })

    expect(repere).toHaveStyle({ left: '46%', top: '52%' })
    expect(screen.getByTestId('apercu-telephone')).toHaveStyle({ objectPosition: '46% 52%' })
    expect(screen.getByTestId('apercu-ordinateur')).toHaveStyle({ objectPosition: '46% 52%' })
  })

  it('les flèches du clavier bougent le repère de 5 %', async () => {
    const user = userEvent.setup()
    rendre(faux())
    await choisir(user)
    const repere = await screen.findByRole('button', { name: 'Point important' })
    repere.focus()
    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowDown}{ArrowLeft}')
    expect(screen.getByTestId('apercu-ordinateur')).toHaveStyle({ objectPosition: '55% 55%' })
  })

  it('photo trop petite connue d’avance : message du haut de l’accueil, rien d’envoyé', async () => {
    const user = userEvent.setup()
    const envoyer = faux({ preparer: vi.fn(async () => ({ etat: 'pret' as const, envoi: new Blob(['x']), largeurOrigine: 1000 })) })
    rendre(envoyer)
    await choisir(user)
    expect(
      await screen.findByText(
        "Cette photo est trop petite pour le haut de l'accueil, elle serait floue. Choisissez une photo d'au moins 1600 px de large.",
      ),
    ).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Enregistrer' })).toBeNull()
    expect(envoyer.signer).not.toHaveBeenCalled()
  })

  it('le serveur répond « trop petite » : le même message, le champ texte reste', async () => {
    const user = userEvent.setup()
    const envoyer = faux({ remplacer: vi.fn(async () => ({ etat: 'refuse' as const, raison: 'trop_petite' as const })) })
    rendre(envoyer)
    await choisir(user)
    await user.type(await screen.findByLabelText('En une phrase'), 'Maison en briques')
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))
    expect(
      await screen.findByText(
        "Cette photo est trop petite pour le haut de l'accueil, elle serait floue. Choisissez une photo d'au moins 1600 px de large.",
      ),
    ).toBeVisible()
    expect(screen.getByLabelText('En une phrase')).toHaveValue('Maison en briques')
  })

  it('le message d’une photo de métier nomme la page et le seuil de 800 px', async () => {
    const user = userEvent.setup()
    const envoyer = faux({ preparer: vi.fn(async () => ({ etat: 'pret' as const, envoi: new Blob(['x']), largeurOrigine: 500 })) })
    rendre(envoyer, 'toiture')
    await choisir(user)
    expect(
      await screen.findByText(
        "Cette photo est trop petite pour la page du métier « Toiture », elle serait floue. Choisissez une photo d'au moins 800 px de large.",
      ),
    ).toBeVisible()
  })

  it('envoie dans l’ordre : réduire, signer, téléverser, enregistrer avec le point', async () => {
    const user = userEvent.setup()
    const envoyer = faux()
    rendre(envoyer)
    await choisir(user)
    fireEvent.click(mesurerZone(), { clientX: 92, clientY: 52 })
    await user.type(await screen.findByLabelText('En une phrase'), '  Maison neuve  ')
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))

    expect(await screen.findByText("Enregistré. Sur le site en moins d'une minute.")).toBeVisible()
    expect(envoyer.signer).toHaveBeenCalledTimes(1)
    expect(envoyer.televerser).toHaveBeenCalledWith(expect.any(Blob), SIGNATURE)
    expect(envoyer.remplacer).toHaveBeenCalledWith('heros', {
      publicId: 'essai/betapro/site/nouvelle',
      position: '46% 52%',
      altFr: 'Maison neuve',
    })
    expect(screen.getByRole('link', { name: 'Retour à la photo' })).toHaveAttribute('href', '/admin/photos/heros?retour=accueil')
  })

  it('après « Enregistré », déplacer le point et réenregistrer renvoie la même photo, sans la téléverser deux fois', async () => {
    const user = userEvent.setup()
    const envoyer = faux()
    rendre(envoyer)
    await choisir(user)
    await user.type(await screen.findByLabelText('En une phrase'), 'Maison')
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))
    await screen.findByText("Enregistré. Sur le site en moins d'une minute.")

    fireEvent.click(mesurerZone(), { clientX: 20, clientY: 80 })
    expect(screen.queryByText("Enregistré. Sur le site en moins d'une minute.")).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))
    await screen.findByText("Enregistré. Sur le site en moins d'une minute.")

    expect(envoyer.televerser).toHaveBeenCalledTimes(1)
    expect(envoyer.remplacer).toHaveBeenLastCalledWith('heros', expect.objectContaining({ publicId: 'essai/betapro/site/nouvelle', position: '10% 80%' }))
  })

  it('un double clic sur « Enregistrer » n’envoie qu’une photo', async () => {
    const user = userEvent.setup()
    let liberer: () => void = () => {}
    const envoyer = faux({ televerser: vi.fn(() => new Promise<string>((r) => (liberer = () => r('essai/betapro/site/x')))) })
    rendre(envoyer)
    await choisir(user)
    await user.type(await screen.findByLabelText('En une phrase'), 'Maison')
    const bouton = screen.getByRole('button', { name: 'Enregistrer' })
    await user.dblClick(bouton)
    await waitFor(() => expect(bouton).toBeDisabled())
    liberer()
    await screen.findByText("Enregistré. Sur le site en moins d'une minute.")
    expect(envoyer.signer).toHaveBeenCalledTimes(1)
    expect(envoyer.televerser).toHaveBeenCalledTimes(1)
    expect(envoyer.remplacer).toHaveBeenCalledTimes(1)
  })

  it('pendant l’envoi, on ne peut pas choisir une autre photo : celle enregistrée est celle de l’aperçu', async () => {
    const user = userEvent.setup()
    let liberer: () => void = () => {}
    const envoyer = faux({ televerser: vi.fn(() => new Promise<string>((r) => (liberer = () => r('essai/betapro/site/premiere')))) })
    rendre(envoyer)
    await choisir(user)
    await user.type(await screen.findByLabelText('En une phrase'), 'Maison')
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))

    const galerie = screen.getByLabelText('Choisir dans la galerie')
    const appareil = screen.getByLabelText('Prendre une photo')
    await waitFor(() => expect(galerie).toBeDisabled())
    expect(appareil).toBeDisabled()
    await user.upload(galerie, new File(['y'], 'b.jpg', { type: 'image/jpeg' }))
    expect(envoyer.preparer).toHaveBeenCalledTimes(1)

    liberer()
    await screen.findByText("Enregistré. Sur le site en moins d'une minute.")
    expect(envoyer.remplacer).toHaveBeenCalledWith('heros', expect.objectContaining({ publicId: 'essai/betapro/site/premiere' }))
    expect(galerie).toBeEnabled()
    expect(appareil).toBeEnabled()
  })

  it('sans phrase, demande de décrire la photo et n’envoie rien', async () => {
    const user = userEvent.setup()
    const envoyer = faux()
    rendre(envoyer)
    await choisir(user)
    await user.click(await screen.findByRole('button', { name: 'Enregistrer' }))
    expect(screen.getByText('Décrivez la photo.')).toBeVisible()
    expect(envoyer.signer).not.toHaveBeenCalled()
  })

  it('traduction épuisée : le néerlandais est obligatoire et envoyé', async () => {
    const user = userEvent.setup()
    const envoyer = faux()
    rendre(envoyer, 'heros', true)
    await choisir(user)
    await user.type(await screen.findByLabelText('En une phrase'), 'Maison')
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))
    expect(screen.getByText('Écrivez aussi le texte en néerlandais.')).toBeVisible()
    expect(envoyer.signer).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText('En néerlandais'), 'Huis')
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))
    await screen.findByText("Enregistré. Sur le site en moins d'une minute.")
    expect(envoyer.remplacer).toHaveBeenCalledWith('heros', expect.objectContaining({ altNl: 'Huis' }))
  })

  it('le serveur réclame le néerlandais : le champ apparaît avec le message', async () => {
    const user = userEvent.setup()
    const envoyer = faux({ remplacer: vi.fn(async () => ({ etat: 'refuse' as const, raison: 'nl_manquant' as const })) })
    rendre(envoyer)
    await choisir(user)
    await user.type(await screen.findByLabelText('En une phrase'), 'Maison')
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))
    expect(await screen.findByText('Écrivez aussi le texte en néerlandais.')).toBeVisible()
    expect(screen.getByLabelText('En néerlandais')).toBeVisible()
  })

  it('session expirée : message, lien de reconnexion, phrase gardée', async () => {
    const user = userEvent.setup()
    const envoyer = faux({ signer: vi.fn(async () => ({ etat: 'session_expiree' as const })) })
    rendre(envoyer)
    await choisir(user)
    await user.type(await screen.findByLabelText('En une phrase'), 'Maison')
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))
    expect(await screen.findByText(/Votre session a expiré\./)).toBeVisible()
    expect(screen.getByRole('link', { name: 'Reconnectez-vous.' })).toHaveAttribute('href', '/admin/connexion')
    expect(screen.getByLabelText('En une phrase')).toHaveValue('Maison')
    expect(envoyer.televerser).not.toHaveBeenCalled()
  })

  it('erreur technique : message à réessayer, bouton de nouveau actif, sans renvoyer la photo', async () => {
    const user = userEvent.setup()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const remplacer = vi.fn<Envoi['remplacer']>().mockRejectedValueOnce(new Error('réseau')).mockResolvedValueOnce({ etat: 'ok' })
    const envoyer = faux({ remplacer })
    rendre(envoyer)
    await choisir(user)
    await user.type(await screen.findByLabelText('En une phrase'), 'Maison')
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))
    expect(await screen.findByText('Un problème est survenu. Réessayez dans un instant.')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))
    await screen.findByText("Enregistré. Sur le site en moins d'une minute.")
    expect(envoyer.televerser).toHaveBeenCalledTimes(1)
  })

  it('photo trop lourde même réduite : message clair', async () => {
    const user = userEvent.setup()
    rendre(faux({ preparer: vi.fn(async () => ({ etat: 'trop_lourde' as const })) }))
    await choisir(user)
    expect(await screen.findByText('Cette photo dépasse 10 Mo, même réduite. Choisissez-en une autre.')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Enregistrer' })).toBeNull()
  })

  describe('Choisir parmi mes photos', () => {
    const GRANDE: PhotoChoisissable = { publicId: 'essai/betapro/realisations/cuisine', largeur: 2400, hauteur: 1600, titreFr: 'Cuisine ouverte', titreNl: 'Open keuken', demo: false }
    const PETITE: PhotoChoisissable = { publicId: 'essai/betapro/realisations/niche', largeur: 900, hauteur: 600, titreFr: 'Niche', titreNl: 'Nis', demo: true }

    it('sans l’option, la grille est absente et les deux envois de fichier restent', () => {
      rendre(faux(), 'heros', false, [GRANDE])
      expect(screen.getByLabelText('Choisir dans la galerie')).toBeInTheDocument()
      expect(screen.queryByText('Cuisine ouverte')).toBeNull()
    })

    it('montre la grille avec les titres, grise une photo trop étroite et ne la laisse pas choisir', () => {
      rendre(faux(), 'heros', false, [GRANDE, PETITE], true)
      expect(screen.getByRole('button', { name: /Cuisine ouverte/ })).toBeEnabled()
      const petite = screen.getByRole('button', { name: /Niche/ })
      expect(petite).toBeDisabled()
      expect(screen.getByText('Trop petite pour cet endroit')).toBeVisible()
      expect(screen.getAllByText('Trop petite pour cet endroit')).toHaveLength(1)
    })

    it('une réalisation de démo porte le badge « Démo », pas les autres', () => {
      rendre(faux(), 'heros', false, [GRANDE, PETITE], true)
      expect(screen.getAllByText('Démo')).toHaveLength(1)
      expect(within(screen.getByRole('button', { name: /Niche/ })).getByText('Démo')).toBeVisible()
    })

    it("sans réalisation : « Aucune réalisation pour l'instant. »", () => {
      rendre(faux(), 'heros', false, [], true)
      expect(screen.getByText("Aucune réalisation pour l'instant.")).toBeVisible()
    })

    it('choisir une photo passe aux étapes 2 à 4 sans aucun envoi, pré-remplit le texte et envoie son identifiant', async () => {
      const user = userEvent.setup()
      const e = faux()
      rendre(e, 'heros', false, [GRANDE, PETITE], true)
      await user.click(screen.getByRole('button', { name: /Cuisine ouverte/ }))
      expect(await screen.findByRole('heading', { name: /le point important/ })).toBeVisible()
      expect(screen.getByLabelText('En une phrase')).toHaveValue('Cuisine ouverte')
      await user.click(screen.getByRole('button', { name: 'Enregistrer' }))
      await waitFor(() =>
        expect(e.remplacer).toHaveBeenCalledWith('heros', {
          publicId: 'essai/betapro/realisations/cuisine',
          position: '50% 50%',
          altFr: 'Cuisine ouverte',
          altNl: 'Open keuken',
        }),
      )
      expect(e.signer).not.toHaveBeenCalled()
      expect(e.televerser).not.toHaveBeenCalled()
      expect(e.preparer).not.toHaveBeenCalled()
    })

    it('après le choix dans une longue grille, la suite vient à l’écran', async () => {
      const user = userEvent.setup()
      const defiler = vi.fn()
      Element.prototype.scrollIntoView = defiler
      rendre(faux(), 'heros', false, [GRANDE, PETITE], true)
      expect(defiler).not.toHaveBeenCalled()
      await user.click(screen.getByRole('button', { name: /Cuisine ouverte/ }))
      await waitFor(() => expect(defiler).toHaveBeenCalledTimes(1))
      expect(within(defiler.mock.instances[0] as unknown as HTMLElement).getByRole('heading', { name: /le point important/ })).toBeVisible()
      Reflect.deleteProperty(Element.prototype, 'scrollIntoView')
    })

    it('on peut passer à l’envoi d’un fichier, qui repart alors à neuf', async () => {
      const user = userEvent.setup()
      const e = faux()
      rendre(e, 'heros', false, [GRANDE], true)
      await user.click(screen.getByRole('button', { name: /Cuisine ouverte/ }))
      await choisir(user)
      await user.click(await screen.findByRole('button', { name: 'Enregistrer' }))
      await waitFor(() => expect(e.televerser).toHaveBeenCalled())
      expect(e.remplacer).toHaveBeenCalledWith('heros', expect.objectContaining({ publicId: 'essai/betapro/site/nouvelle' }))
    })
  })
})
