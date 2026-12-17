import type { ExpenseAdvice } from '../../domain/advice'
import { IonIcon } from './IonIcon'

const ICON = { ok: 'checkmark-circle-outline', attention: 'alert-circle-outline', avoid: 'close-circle-outline', unknown: 'help-circle-outline' } as const

/** Parecer de um gasto: veredito colorido (com ícone e texto, nunca só cor), explicação e os números usados. */
export function AdviceCard({ advice }: { advice: ExpenseAdvice }) {
  return (
    <section className={`advice advice--${advice.verdict}`} aria-label="Parecer do gasto">
      <header className="advice__head">
        <IonIcon name={ICON[advice.verdict]} />
        <strong>{advice.title}</strong>
      </header>
      <p className="advice__message">{advice.message}</p>
      {advice.facts.length > 0 && (
        <dl className="advice__facts">
          {advice.facts.map((f) => (
            <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>
          ))}
        </dl>
      )}
      {advice.hint && <p className="advice__hint">{advice.hint}</p>}
    </section>
  )
}
