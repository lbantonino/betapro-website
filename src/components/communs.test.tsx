// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { COORDONNEES_PAR_DEFAUT } from '@/content/entreprise'
import { IMAGES } from '@/content/images'
import { BandeauPage } from './BandeauPage'
import { PageSite } from './PageSite'
import { Photo } from './Photo'

beforeEach(() => vi.stubEnv('CLOUDINARY_CLOUD_NAME', 'demo'))

/* Fait défiler la page jusqu'à « y » pixels, comme la molette. */
function defiler(y: number) {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true })
  fireEvent.scroll(window)
}

describe('PageSite', () => {
  it('relie le sélecteur de langue à la même page', () => {
    render(
      <PageSite langue="fr" page="metier" metier="toiture" galerieVisible={false} images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT}>
        <p>x</p>
      </PageSite>,
    )
    const nl = screen.getByRole('link', { name: 'NL' })
    expect(nl).toHaveAttribute('href', '/nl/diensten/dakwerken')
    expect(nl).toHaveAttribute('hreflang', 'nl-BE')
    expect(screen.getByRole('link', { name: 'FR' })).toHaveAttribute('aria-current', 'true')
  })

  it('cache Réalisations tant que la galerie est vide', () => {
    const { rerender } = render(
      <PageSite langue="fr" page="accueil" galerieVisible={false} images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT}>
        <p>x</p>
      </PageSite>,
    )
    expect(screen.queryByRole('link', { name: 'Réalisations' })).toBeNull()
    rerender(
      <PageSite langue="fr" page="accueil" galerieVisible images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT}>
        <p>x</p>
      </PageSite>,
    )
    expect(screen.getAllByRole('link', { name: 'Réalisations' })[0]).toHaveAttribute('href', '/fr/realisations')
  })

  it("n'a plus de page À propos : Accueil, Services, Réalisations, Contact", () => {
    render(
      <PageSite langue="fr" page="services" galerieVisible images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT}>
        <p>x</p>
      </PageSite>,
    )
    expect(screen.queryByRole('link', { name: 'À propos' })).toBeNull()
    const menu = screen.getAllByRole('navigation', { name: 'Menu principal' })[0]
    expect(within(menu).getAllByRole('link').map((a) => a.textContent)).toEqual([
      'Accueil',
      'Services',
      'Réalisations',
      'Contact',
    ])
  })

  it('ouvre le sous-menu des services avec chaque métier', async () => {
    const user = userEvent.setup()
    render(
      <PageSite langue="fr" page="accueil" galerieVisible images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT}>
        <p>x</p>
      </PageSite>,
    )
    const bouton = screen.getByRole('button', { name: 'Afficher les services' })
    expect(bouton).toHaveAttribute('aria-expanded', 'false')
    await user.click(bouton)
    expect(bouton).toHaveAttribute('aria-expanded', 'true')
    const sousMenu = document.getElementById(bouton.getAttribute('aria-controls')!)!
    const liens = within(sousMenu).getAllByRole('link')
    expect(liens).toHaveLength(9)
    for (const lien of liens.slice(0, 8)) expect(lien.querySelector('img')).not.toBeNull()
    expect(within(sousMenu).getByRole('link', { name: /^Un autre projet\s\?$/ })).toHaveAttribute('href', '/fr/contact#devis')
    expect(within(sousMenu).getByRole('list')).toHaveClass('lg:grid-cols-9')
    expect(within(sousMenu).getByRole('link', { name: 'Électricité' })).toHaveAttribute('href', '/fr/services/electricite')
    await user.keyboard('{Escape}')
    expect(bouton).toHaveAttribute('aria-expanded', 'false')
  })

  it('referme le panneau Services quand on touche la page ailleurs, pas quand on touche le panneau', async () => {
    const user = userEvent.setup()
    render(
      <PageSite langue="fr" page="accueil" galerieVisible images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT}>
        <p>ailleurs</p>
      </PageSite>,
    )
    const bouton = screen.getByRole('button', { name: 'Afficher les services' })
    await user.click(bouton)
    const panneau = document.getElementById(bouton.getAttribute('aria-controls')!)!
    fireEvent.pointerDown(panneau, { pointerType: 'touch' })
    expect(bouton).toHaveAttribute('aria-expanded', 'true')
    fireEvent.pointerDown(screen.getByText('ailleurs'), { pointerType: 'touch' })
    expect(bouton).toHaveAttribute('aria-expanded', 'false')
  })

  it('garde tout le panneau Services atteignable sur un écran bas : il défile, en 5 colonnes sur tablette', async () => {
    const user = userEvent.setup()
    render(
      <PageSite langue="fr" page="accueil" galerieVisible images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT}>
        <p>x</p>
      </PageSite>,
    )
    const bouton = screen.getByRole('button', { name: 'Afficher les services' })
    await user.click(bouton)
    const panneau = document.getElementById(bouton.getAttribute('aria-controls')!)!
    expect(panneau).toHaveClass('max-h-dvh', 'overflow-y-auto', 'overscroll-contain')
    expect(within(panneau).getByRole('list')).toHaveClass('grid-cols-5', 'lg:grid-cols-9')
  })

  it('montre chaque métier dans le menu plein écran du bouton ☰', async () => {
    const user = userEvent.setup()
    render(
      <PageSite langue="nl" page="accueil" galerieVisible images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT}>
        <p>x</p>
      </PageSite>,
    )
    const burger = screen.getByRole('button', { name: 'Menu openen' })
    await user.click(burger)
    const panneau = document.getElementById(burger.getAttribute('aria-controls')!)!
    expect(within(panneau).getByRole('link', { name: 'Dakwerken' })).toHaveAttribute('href', '/nl/diensten/dakwerken')
    const vignettes = within(panneau)
      .getAllByRole('link')
      .filter((lien) => lien.querySelector('img'))
    expect(vignettes).toHaveLength(8)
    expect(within(panneau).getByRole('link', { name: 'Een ander project?' })).toHaveAttribute('href', '/nl/contact#devis')
    expect(within(panneau).getByText('Onze 8 vakgebieden')).toBeVisible()
    expect(within(panneau).getByText('Swipe')).toBeVisible()
  })

  it('met FR / NL dans le menu du bouton ☰', async () => {
    const user = userEvent.setup()
    render(
      <PageSite langue="fr" page="metier" metier="toiture" galerieVisible images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT}>
        <p>x</p>
      </PageSite>,
    )
    const burger = screen.getByRole('button', { name: 'Ouvrir le menu' })
    await user.click(burger)
    const panneau = document.getElementById(burger.getAttribute('aria-controls')!)!
    expect(within(panneau).getByRole('link', { name: 'NL' })).toHaveAttribute('href', '/nl/diensten/dakwerken')
    expect(within(panneau).getByRole('link', { name: 'FR' })).toHaveAttribute('aria-current', 'true')
  })

  it('garde la barre noire en haut, sans contour, avec tous ses liens, même après défilement', async () => {
    render(
      <PageSite langue="fr" page="accueil" galerieVisible images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT}>
        <p>x</p>
      </PageSite>,
    )
    const entete = document.querySelector('header')!
    expect(entete).toHaveClass('fixed', 'top-0')
    const barre = entete.querySelector('[data-barre]')!
    expect(barre).toHaveClass('bg-noir')
    expect(barre.className).not.toMatch(/\bborder/)
    defiler(400)
    await new Promise((r) => setTimeout(r, 50))
    const menu = screen.getAllByRole('navigation', { name: 'Menu principal' })[0]
    expect(within(menu).getByRole('link', { name: 'Contact' })).toBeVisible()
    defiler(0)
  })

  it('colle la barre en haut, d’un bord à l’autre, sur téléphone comme sur ordinateur', () => {
    render(
      <PageSite langue="fr" page="accueil" galerieVisible images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT}>
        <p>x</p>
      </PageSite>,
    )
    const entete = document.querySelector('header')!
    expect(entete.className).not.toMatch(/\b(pt|px)-/)
    const barre = entete.querySelector('[data-barre]')!
    expect(barre).not.toHaveClass('conteneur')
    expect(barre.className).not.toMatch(/rounded|shadow/)
    // Le contenu de la barre reste aligné sur la largeur du site.
    expect(barre.firstElementChild).toHaveClass('conteneur')
  })

  describe('la couleur de la barre sur ordinateur', () => {
    /* Le navigateur de test n'a pas d'IntersectionObserver : on garde ce que
       la barre lui demande, et on lui répond à la main. */
    let repondre: (surPhoto: boolean) => void
    const observes: Element[] = []
    beforeEach(() => {
      observes.length = 0
      vi.stubGlobal(
        'IntersectionObserver',
        class {
          constructor(rappel: (e: { isIntersecting: boolean }[]) => void) {
            repondre = (surPhoto) => act(() => rappel([{ isIntersecting: surPhoto }]))
          }
          observe(e: Element) {
            observes.push(e)
          }
          disconnect() {}
        },
      )
      return () => vi.unstubAllGlobals()
    })
    const entete = () => document.querySelector('header')!

    it('est noire sur la photo du haut, rouge sur le fond noir, et redevient noire en remontant', () => {
      render(
        <PageSite langue="fr" page="services" galerieVisible images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT}>
          <BandeauPage langue="fr" titre="Nos services" images={IMAGES} image="services" />
        </PageSite>,
      )
      expect(observes).toEqual([document.querySelector('[data-haut-photo]')])
      expect(entete()).toHaveAttribute('data-fond', 'noir')
      repondre(false)
      expect(entete()).toHaveAttribute('data-fond', 'rouge')
      repondre(true)
      expect(entete()).toHaveAttribute('data-fond', 'noir')
    })

    it('est rouge dès l’arrivée sur une page sans photo', () => {
      render(
        <PageSite langue="fr" page="mentions" galerieVisible images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT}>
          <BandeauPage langue="fr" titre="Mentions légales" images={IMAGES} />
        </PageSite>,
      )
      expect(observes).toEqual([])
      expect(entete()).toHaveAttribute('data-fond', 'rouge')
    })

    it('sur la barre rouge, passe le logo en blanc et le mot de la page en cours en noir', () => {
      render(
        <PageSite langue="fr" page="accueil" galerieVisible images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT}>
          <p>x</p>
        </PageSite>,
      )
      expect(entete().querySelector('[data-barre]')).toHaveClass('barre-rouge:bg-rouge')
      for (const image of within(entete()).getByRole('link', { name: 'BetaPro, accueil' }).querySelectorAll('img'))
        expect(image).toHaveClass('barre-rouge:brightness-0', 'barre-rouge:invert')
      const menu = screen.getAllByRole('navigation', { name: 'Menu principal' })[0]
      expect(within(menu).getByRole('link', { name: 'Accueil' })).toHaveClass('barre-rouge:text-noir')
      expect(within(menu).getByRole('link', { name: 'Contact' })).not.toHaveClass('barre-rouge:text-noir')
    })
  })

  it('met le mot de la page en cours en rouge, sans fond, Services compris', () => {
    const { unmount } = render(
      <PageSite langue="fr" page="accueil" galerieVisible images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT}>
        <p>x</p>
      </PageSite>,
    )
    const menu = () => screen.getAllByRole('navigation', { name: 'Menu principal' })[0]
    const accueil = within(menu()).getByRole('link', { name: 'Accueil' })
    expect(accueil).toHaveAttribute('aria-current', 'page')
    expect(accueil).toHaveClass('text-rouge')
    expect(accueil).not.toHaveClass('bg-rouge')
    expect(within(menu()).getByRole('link', { name: 'Contact' })).not.toHaveClass('text-rouge')
    unmount()
    render(
      <PageSite langue="fr" page="metier" metier="toiture" galerieVisible images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT}>
        <p>x</p>
      </PageSite>,
    )
    const services = within(menu()).getByRole('link', { name: 'Services' })
    expect(services).toHaveAttribute('aria-current', 'page')
    expect(services).toHaveClass('text-rouge')
    expect(services.parentElement).not.toHaveClass('bg-rouge')
    // La flèche suit le mot.
    expect(screen.getByRole('button', { name: 'Afficher les services' })).toHaveClass('text-rouge')
  })

  it('garde le sous-menu Services ouvert quand on fait défiler', async () => {
    const user = userEvent.setup()
    render(
      <PageSite langue="fr" page="accueil" galerieVisible images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT}>
        <p>x</p>
      </PageSite>,
    )
    const bouton = screen.getByRole('button', { name: 'Afficher les services' })
    await user.click(bouton)
    defiler(400)
    await new Promise((r) => setTimeout(r, 50))
    expect(bouton).toHaveAttribute('aria-expanded', 'true')
    defiler(0)
  })

  it('ne montre le bouton ☰ que sur téléphone', () => {
    render(
      <PageSite langue="fr" page="accueil" galerieVisible images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT}>
        <p>x</p>
      </PageSite>,
    )
    expect(screen.getByRole('button', { name: 'Ouvrir le menu' })).toHaveClass('md:hidden')
  })

  it('garde la croix du menu ☰ ouvert, même si le téléphone tourné devient aussi large qu’une tablette', async () => {
    const user = userEvent.setup()
    render(
      <PageSite langue="fr" page="accueil" galerieVisible images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT}>
        <p>x</p>
      </PageSite>,
    )
    await user.click(screen.getByRole('button', { name: 'Ouvrir le menu' }))
    const croix = screen.getByRole('button', { name: 'Fermer le menu' })
    expect(croix).not.toHaveClass('md:hidden')
    await user.click(croix)
    expect(screen.getByRole('button', { name: 'Ouvrir le menu' })).toHaveClass('md:hidden')
  })

  it('ne réserve aucun espace pour la barre : elle est posée au-dessus du contenu', () => {
    render(
      <PageSite langue="fr" page="mentions" galerieVisible images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT}>
        <p>contenu</p>
      </PageSite>,
    )
    expect(document.getElementById('contenu')!.firstElementChild).toHaveTextContent('contenu')
  })

  it('range le pied de page en logo, navigation, contact et entreprise', () => {
    render(
      <PageSite langue="nl" page="contact" galerieVisible images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT}>
        <p>x</p>
      </PageSite>,
    )
    const pied = screen.getByRole('contentinfo')
    expect(within(pied).getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'Navigatie',
      'Contact',
      'Bedrijf',
    ])
    const navigation = within(pied).getByRole('navigation', { name: 'Navigatie' })
    expect(within(navigation).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual([
      '/nl',
      '/nl/diensten',
      '/nl/realisaties',
      '/nl/contact',
    ])
  })

  it('ouvre et ferme le menu mobile', async () => {
    const user = userEvent.setup()
    render(
      <PageSite langue="fr" page="accueil" galerieVisible={false} images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT}>
        <p>x</p>
      </PageSite>,
    )
    const burger = screen.getByRole('button', { name: /menu/i })
    expect(burger).toHaveAttribute('aria-expanded', 'false')
    await user.click(burger)
    expect(burger).toHaveAttribute('aria-expanded', 'true')
    await user.keyboard('{Escape}')
    expect(burger).toHaveAttribute('aria-expanded', 'false')
    await user.click(burger)
    // jsdom ne sait pas changer de page : on garde le clic, sans la navigation
    document.addEventListener('click', (e) => e.preventDefault(), { once: true })
    const panneau = document.getElementById(burger.getAttribute('aria-controls')!)!
    await user.click(within(panneau).getByRole('link', { name: 'Contact' }))
    expect(burger).toHaveAttribute('aria-expanded', 'false')
  })

  it('relie la barre mobile au téléphone et au WhatsApp de BetaPro', () => {
    render(
      <PageSite langue="fr" page="accueil" galerieVisible={false} images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT}>
        <p>x</p>
      </PageSite>,
    )
    expect(screen.getByText('Appeler').closest('a')).toHaveAttribute('href', 'tel:+32477492422')
    expect(screen.getByText('WhatsApp').closest('a')?.getAttribute('href')).toMatch(/^https:\/\/wa\.me\/32477492422/)
    expect(screen.getByRole('link', { name: 'Être rappelé' })).toHaveAttribute('href', '/fr/contact#rappel')
  })

  it('affiche d’autres coordonnées dans le pied de page et la barre mobile, liens compris', () => {
    const autres = {
      ...COORDONNEES_PAR_DEFAUT,
      telephoneE164: '+3221234567',
      whatsappE164: '+32470123456',
      email: 'autre@exemple.be',
      adresse: 'Rue Haute 1',
      codePostal: '1000',
      commune: 'Bruxelles',
    }
    render(
      <PageSite langue="fr" page="accueil" galerieVisible={false} images={IMAGES} coordonnees={autres}>
        <p>x</p>
      </PageSite>,
    )
    const pied = within(screen.getByRole('contentinfo'))
    expect(pied.getByRole('link', { name: '+32 2 123 45 67' })).toHaveAttribute('href', 'tel:+3221234567')
    expect(pied.getByRole('link', { name: 'autre@exemple.be' })).toHaveAttribute('href', 'mailto:autre@exemple.be')
    expect(pied.getByText('Rue Haute 1, 1000 Bruxelles')).toBeVisible()
    expect(screen.getByText('Appeler').closest('a')).toHaveAttribute('href', 'tel:+3221234567')
    expect(screen.getByText('WhatsApp').closest('a')?.getAttribute('href')).toMatch(/^https:\/\/wa\.me\/32470123456/)
  })

  it('n’a pas de bouton WhatsApp actif sans numéro WhatsApp', () => {
    render(
      <PageSite
        langue="fr"
        page="accueil"
        galerieVisible={false}
        images={IMAGES}
        coordonnees={{ ...COORDONNEES_PAR_DEFAUT, whatsappE164: null }}
      >
        <p>x</p>
      </PageSite>,
    )
    expect(screen.queryByText('WhatsApp')).toBeNull()
    expect(screen.getByText('Appeler')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Être rappelé' })).toBeVisible()
  })

  it('ne rend jamais de lien mailto sans e-mail dans le pied de page', () => {
    render(
      <PageSite
        langue="fr"
        page="accueil"
        galerieVisible={false}
        images={IMAGES}
        coordonnees={{ ...COORDONNEES_PAR_DEFAUT, email: '' }}
      >
        <p>x</p>
      </PageSite>,
    )
    expect(document.querySelector('a[href^="mailto:"]')).toBeNull()
  })

  it('parle néerlandais sur les pages néerlandaises', () => {
    render(
      <PageSite langue="nl" page="contact" galerieVisible={false} images={IMAGES} coordonnees={COORDONNEES_PAR_DEFAUT}>
        <p>x</p>
      </PageSite>,
    )
    expect(screen.getAllByRole('link', { name: 'Diensten' })[0]).toHaveAttribute('href', '/nl/diensten')
    expect(screen.getByRole('link', { name: 'Teruggebeld worden' })).toHaveAttribute('href', '/nl/contact#rappel')
    expect(screen.getByRole('link', { name: 'Wettelijke vermeldingen' })).toHaveAttribute(
      'href',
      '/nl/wettelijke-vermeldingen',
    )
  })
})

describe('Photo', () => {
  it('sert la photo depuis Cloudinary, en plusieurs largeurs', () => {
    render(<Photo publicId="betapro/site/plans" alt="" largeurs={[480, 800]} />)
    const img = document.querySelector('img')!
    expect(img.getAttribute('srcset')).toContain('w_800/betapro/site/plans 800w')
    expect(img).toHaveAttribute('loading', 'lazy')
  })

  it("avec une position, ne recadre pas chez Cloudinary : le navigateur recadre avec object-position", () => {
    render(<Photo publicId="betapro/site/plans" alt="" largeurs={[480, 800]} ratio={1} position="30% 70%" />)
    const img = document.querySelector('img')!
    expect(img.getAttribute('src')).not.toContain('h_')
    expect(img.getAttribute('srcset')).not.toContain('h_')
    expect(img.style.objectPosition).toBe('30% 70%')
    expect(img.style.objectFit).toBe('cover')
    expect(img.style.aspectRatio).toBe('1 / 1')
  })

  it('avec une position dans une case plus étroite que la photo (tuile carrée), demande des photos 1,5 fois plus larges', () => {
    render(<Photo publicId="betapro/site/plans" alt="" largeurs={[320, 800]} ratio={1} position="30% 70%" />)
    const img = document.querySelector('img')!
    // La largeur annoncée au navigateur reste celle de la case ; la photo envoyée est plus large.
    expect(img.getAttribute('srcset')).toBe(
      'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_480/betapro/site/plans 320w, https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_1200/betapro/site/plans 800w',
    )
    expect(img.getAttribute('src')).toContain('w_1200/')
  })

  it('avec une position dans une case aussi large que la photo, ou sans rapport connu, garde les largeurs', () => {
    render(<Photo publicId="a" alt="" largeurs={[480, 800]} ratio={16 / 9} position="30% 70%" />)
    render(<Photo publicId="b" alt="" largeurs={[480, 800]} position="30% 70%" />)
    const [large, libre] = document.querySelectorAll('img')
    expect(large.getAttribute('srcset')).toContain('w_800/a 800w')
    expect(libre.getAttribute('srcset')).toContain('w_800/b 800w')
  })

  it('sans position, garde le recadrage de Cloudinary', () => {
    render(<Photo publicId="betapro/site/plans" alt="" largeurs={[480, 800]} ratio={1} />)
    const img = document.querySelector('img')!
    expect(img.getAttribute('src')).toContain('h_800')
    expect(img.getAttribute('srcset')).toContain('c_fill,g_auto,w_480,h_480')
  })

  it('charge en priorité une photo du haut de page', () => {
    render(<Photo publicId="x" alt="" prioritaire />)
    const img = document.querySelector('img')!
    expect(img).not.toHaveAttribute('loading', 'lazy')
    expect(img).toHaveAttribute('fetchpriority', 'high')
  })
})
