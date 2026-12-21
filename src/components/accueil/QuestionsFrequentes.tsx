import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'

/* Les questions fréquentes, réunies sur l'accueil : le titre à gauche, les
   questions à droite, chacune s'ouvre sur sa réponse. */
export function QuestionsFrequentes({ langue }: { langue: Langue }) {
  const q = TEXTES[langue].accueil.questions
  return (
    <section aria-labelledby="titre-questions" className="marges pb-20 md:pb-28">
      <div className="conteneur grid gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <h2 id="titre-questions" className="titre-section m-0 text-center md:text-left">
          {q.titre}
        </h2>
        <div>
          {q.liste.map((item) => (
            <details key={item.question} className="group border-t border-bordure last:border-b">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-6 py-5 text-[18px] font-semibold text-white [&::-webkit-details-marker]:hidden">
                {item.question}
                <span aria-hidden="true" className="relative h-4 w-4 shrink-0">
                  <span className="absolute top-[7px] left-0 h-0.5 w-4 bg-rouge" />
                  <span className="absolute top-0 left-[7px] h-4 w-0.5 bg-rouge transition-transform duration-200 group-open:scale-y-0" />
                </span>
              </summary>
              <p className="m-0 max-w-[640px] pb-6 text-[17px] leading-[1.6] text-texte-2">{item.reponse}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
