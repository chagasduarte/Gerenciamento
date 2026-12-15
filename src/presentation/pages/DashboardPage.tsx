import { useEffect, useState } from 'react'
import type { DashboardGateway } from '../../application/dashboardGateway'
import { MONTH_LABELS, type InstallmentPlan, type MonthProjection } from '../../domain/dashboard'
import { ChartCard } from '../charts/ChartCard'
import { brl } from '../charts/chartUtils'
import { ColumnChart } from '../charts/ColumnChart'
import { InstallmentTimeline } from '../charts/InstallmentTimeline'
import { LineChart } from '../charts/LineChart'
import './DashboardPage.css'

// Cores categóricas validadas (passo escuro) contra a superfície do cartão #021c22.
const C = { income: '#338ced', expense: '#e76624', accumulated: '#00a888', monthly: '#9887ef' }
const MIN_YEAR = 2000
const MAX_YEAR = 2100

export function DashboardPage({ gateway }: { gateway: DashboardGateway }) {
  const [year, setYear] = useState(() => new Date().getFullYear())
  const [projection, setProjection] = useState<MonthProjection[] | null>(null)
  const [plans, setPlans] = useState<InstallmentPlan[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    Promise.all([gateway.projection(year), gateway.installments(year)])
      .then(([p, i]) => {
        if (cancelled) return
        setProjection(p)
        setPlans(i)
        setError(null)
      })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : 'Erro ao carregar o dashboard.'))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [gateway, year])

  const changeYear = (delta: number) => {
    setLoading(true)
    setYear((y) => Math.min(MAX_YEAR, Math.max(MIN_YEAR, y + delta)))
  }

  const months = projection ?? []
  const fmt = (n: number) => brl.format(n)

  return (
    <main className="dash">
      <div className="dash__filters">
        <h1>Dashboard</h1>
        <div className="year-picker" role="group" aria-label="Ano">
          <button type="button" onClick={() => changeYear(-1)} disabled={year <= MIN_YEAR} aria-label="Ano anterior">‹</button>
          <span aria-live="polite">{year}</span>
          <button type="button" onClick={() => changeYear(1)} disabled={year >= MAX_YEAR} aria-label="Próximo ano">›</button>
        </div>
      </div>

      {error && <div role="alert" className="dash__error">{error}</div>}

      {/* Ao trocar de ano, mantém o quadro anterior em opacidade reduzida (sem esqueleto nem salto). */}
      <div className={`dash__grid${loading ? ' dash__grid--loading' : ''}`} aria-busy={loading}>
        {projection && (
          <>
            <ChartCard
              title="Evolução Patrimonial"
              subtitle={`Saldo acumulado e saldo de cada mês em ${year}. O acumulado parte do saldo dos anos anteriores.`}
              legend={[
                { name: 'Saldo acumulado', color: C.accumulated, kind: 'line' },
                { name: 'Saldo do mês', color: C.monthly, kind: 'line' },
              ]}
              table={{
                columns: ['Mês', 'Saldo acumulado', 'Saldo do mês'],
                rows: months.map((m) => [MONTH_LABELS[m.month - 1], fmt(m.accumulated), fmt(m.balance)]),
              }}
            >
              <LineChart
                labels={MONTH_LABELS}
                ariaLabel={`Evolução do saldo acumulado e do saldo mensal em ${year}. Use as setas para percorrer os meses.`}
                series={[
                  { name: 'Saldo acumulado', color: C.accumulated, values: months.map((m) => m.accumulated) },
                  { name: 'Saldo do mês', color: C.monthly, values: months.map((m) => m.balance) },
                ]}
              />
            </ChartCard>

            <ChartCard
              title="Entradas e Saídas"
              subtitle={`Totais mensais de ${year}, pagos e pendentes.`}
              legend={[
                { name: 'Entradas', color: C.income, kind: 'bar' },
                { name: 'Saídas', color: C.expense, kind: 'bar' },
              ]}
              table={{
                columns: ['Mês', 'Entradas', 'Saídas'],
                rows: months.map((m) => [MONTH_LABELS[m.month - 1], fmt(m.income), fmt(m.expense)]),
              }}
            >
              <ColumnChart
                labels={MONTH_LABELS}
                ariaLabel={`Entradas e saídas por mês em ${year}. Use as setas para percorrer os meses.`}
                series={[
                  { name: 'Entradas', color: C.income, values: months.map((m) => m.income) },
                  { name: 'Saídas', color: C.expense, values: months.map((m) => m.expense) },
                ]}
              />
            </ChartCard>
          </>
        )}

        {plans && <InstallmentTimeline plans={plans} year={year} />}
      </div>

      {loading && !projection && <p className="dash__loading">Carregando…</p>}
    </main>
  )
}
