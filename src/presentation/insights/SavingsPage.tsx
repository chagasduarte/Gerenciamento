import { useCallback, useEffect, useState } from 'react'
import type { InsightsGateway } from '../../application/insightsGateway'
import { SEVERITY_LABEL, type SavingsTip, type SavingsTips, type TipSeverity } from '../../domain/savings'
import { IonIcon } from '../components/IonIcon'
import { brl2 } from '../dashboard/format'
import '../components/components.css'
import './savings.css'

const ICON: Record<TipSeverity, string> = {
  alert: 'alert-circle-outline', attention: 'alert-circle-outline', info: 'bulb-outline', good: 'checkmark-circle-outline',
}

export function SavingsPage({ gateway }: { gateway: InsightsGateway }) {
  const [reload, setReload] = useState(0)
  const [result, setResult] = useState<{ n: number; data: SavingsTips | null; error: string | null } | null>(null)

  useEffect(() => {
    let cancelled = false
    gateway.savings()
      .then((data) => !cancelled && setResult({ n: reload, data, error: null }))
      .catch((e: unknown) => !cancelled && setResult({ n: reload, data: null, error: e instanceof Error ? e.message : 'Erro inesperado.' }))
    return () => { cancelled = true }
  }, [gateway, reload])

  const refresh = useCallback(() => setReload((n) => n + 1), [])
  const data = result?.data ?? null
  const error = result?.n === reload ? result.error : null
  const loading = result?.n !== reload && !data

  return (
    <div className="savings-wrap screen">
      <div className="savings__top-bar">
        <header className="savings__header">
          <h1 id="savings-title">Dicas de economia</h1>
          <p className="savings__intro">Onde você pode gastar menos, calculado com os seus últimos meses.</p>
        </header>
      </div>

      <section className="savings" aria-labelledby="savings-title">
        {loading && <div className="savings__state" role="status"><span className="spinner" /><span>Analisando seus gastos...</span></div>}
        {error && !data && (
          <div className="savings__state savings__state--error" role="alert">
            <IonIcon name="alert-circle-outline" /><span>{error}</span>
            <button type="button" className="btn btn--outline btn--small" onClick={refresh}>Tentar novamente</button>
          </div>
        )}

        {data && data.hasEnoughData && (
          <article className="savings-summary" aria-label="Resumo do mês analisado">
            <p className="savings-summary__month">Mês analisado: <strong>{data.referenceMonth.charAt(0).toUpperCase() + data.referenceMonth.slice(1)}</strong></p>
            <dl>
              <div><dt>Renda</dt><dd>{brl2.format(data.income)}</dd></div>
              <div><dt>Despesas</dt><dd>{brl2.format(data.expenses)}</dd></div>
              <div>
                <dt>Poupou</dt>
                <dd className={data.savingRate !== null && data.savingRate < 0 ? 'neg' : 'pos'}>
                  {data.savingRate === null ? '—' : `${Math.round(data.savingRate * 100)}%`}
                </dd>
              </div>
            </dl>
          </article>
        )}

        {data && (
          <ul className="savings__list">
            {data.tips.map((tip) => <TipCard key={tip.id} tip={tip} />)}
          </ul>
        )}
      </section>
    </div>
  )
}

function TipCard({ tip }: { tip: SavingsTip }) {
  return (
    <li className={`tip tip--${tip.severity}`}>
      <header className="tip__head">
        <IonIcon name={ICON[tip.severity]} />
        <span className="tip__badge">{SEVERITY_LABEL[tip.severity]}</span>
      </header>
      <h2>{tip.title}</h2>
      <p>{tip.message}</p>
      {tip.monthlySaving !== null && tip.monthlySaving > 0 && (
        <p className="tip__saving">Economia possível: <strong>{brl2.format(tip.monthlySaving)}/mês</strong></p>
      )}
      {tip.facts.length > 0 && (
        <dl className="tip__facts">
          {tip.facts.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}
        </dl>
      )}
    </li>
  )
}
