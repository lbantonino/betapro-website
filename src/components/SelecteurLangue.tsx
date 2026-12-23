import { LANGUES, LOCALE } from '@/lib/i18n'
import { alternatives } from '@/lib/routes'
import { TEXTES } from '@/content/textes'
import type { ContextePage } from './liens'

/* FR / NL : chaque lien mène à la même page dans l'autre langue. */
export function SelecteurLangue({ langue, page, metier }: ContextePage) {
  const adresses = alternatives(page, metier)
  return (
    <nav aria-label={TEXTES[langue].menu.langue} className="flex items-center gap-2.5 text-sm font-semibold">
      {LANGUES.map((l, i) => (
        <span key={l} className="flex items-center gap-2.5">
          {i > 0 && (
            <span aria-hidden="true" className="text-white/30 barre-rouge:text-white/60">
              /
            </span>
          )}
          <a
            href={adresses[l]}
            hrefLang={LOCALE[l]}
            lang={LOCALE[l]}
            aria-current={l === langue ? 'true' : undefined}
            className={`inline-flex min-h-11 min-w-8 items-center justify-center no-underline ${l === langue ? 'text-white' : 'text-white/55 hover:text-white barre-rouge:text-white/75 barre-rouge:hover:text-white'}`}
          >
            {l.toUpperCase()}
          </a>
        </span>
      ))}
    </nav>
  )
}
