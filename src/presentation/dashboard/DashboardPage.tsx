import { useCallback, useEffect, useState } from 'react'
import type { DashboardGateway } from '../../application/dashboardGateway'
import { MONTH_NAMES, type MonthSummary } from '../../domain/dashboard'
import { CategorySpendChart } from './CategorySpendChart'
import { ExpensesCard } from './ExpensesCard'
import { brl0 } from './format'
import { MetricCard } from './MetricCard'
import { MonthSelector } from './MonthSelector'
import { ReceitasDespesasChart } from './ReceitasDespesasChart'
import './dashboard.css'

const ArrowUp = (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 19V5M5 12l7-7 7 7" />
  </svg>
)
const Wallet = (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7zm0 0V6a2 2 0 0 1 2-2h12M16 13.5h2" />
  </svg>
)

export function DashboardPage({ gateway }: { gateway: DashboardGateway }) {
  const [period, setPeriod] = useState(() => {
    const now = new Date()
    return { month: now.getMonth() + 1, year: now.getFullYear() }
  })
  const [reload, setReload] = useState(0)
  const key = `${period.year}-${period.month}-${reload}`
  // O resultado guarda a chave que o originou: "carregando" é derivado (chave pedida ≠ chave carregada).
  const [result, setResult] = useState<{
    key: string
    summary: MonthSummary | null
    error: string | null
  } | null>(null)

  useEffect(() => {
    let cancelled = false
    gateway.summary(period.year, period.month)
      .then((summary) => !cancelled && setResult({ key, summary, error: null }))
      .catch((e) => !cancelled && setResult((r) => ({
        key, summary: r?.summary ?? null,
        error: e instanceof Error ? e.message : 'Erro ao carregar dados do dashboard.',
      })))
    return () => { cancelled = true }
  }, [gateway, period, key])

  const loading = result?.key !== key
  const summary = result?.summary ?? null
  const error = loading ? null : result?.error ?? null

  const step = useCallback((delta: number) => {
    setPeriod(({ month, year }) => {
      const index = year * 12 + (month - 1) + delta
      return { year: Math.floor(index / 12), month: (index % 12) + 1 }
    })
  }, [])

  const revenueTotal = summary?.monthIncome ?? 0
  // Recebido de verdade no mês: o que já foi dado como pago. Sem pendência, é o total; sem nada pago, é zero.
  const revenueReceived = Math.round(Math.max(0, revenueTotal - (summary?.pendingIncome ?? 0)) * 100) / 100
  const expenseTotal = summary?.monthExpenses ?? 0
  const projected = summary?.projectedBalance ?? 0
  // Saldo acumulado = sobras dos meses anteriores + sobra deste mês (o "em Caixa" da pizza) + saldo de todas as contas.
  const accountsBalance = summary?.accountsBalance ?? 0
  const accumulated = (summary?.previousSurplus ?? 0) + (revenueTotal - expenseTotal) + accountsBalance

  return (
    <main className="dashboard-grid">
      <h1 className="sr-only">Dashboard</h1>

      <div className="dashboard-toolbar">
        <MonthSelector
          month={period.month}
          year={period.year}
          onMonth={(month) => setPeriod((p) => ({ ...p, month }))}
          onPrev={() => step(-1)}
          onNext={() => step(1)}
        />
        {loading ? (
          <div className="dashboard-status" role="status"><span className="spinner" />Sincronizando dados...</div>
        ) : (
          <button type="button" className="dashboard-refresh" onClick={() => setReload((n) => n + 1)}
            aria-label="Atualizar dados do dashboard">↻ Atualizar</button>
        )}
      </div>

      {error && (
        <div className="dashboard-error" role="alert">
          <span>{error}</span>
          <button type="button" onClick={() => setReload((n) => n + 1)}>Tentar novamente</button>
        </div>
      )}

      <div className="metric-row">
        <MetricCard title="RECEBIMENTOS" icon={ArrowUp} currentAmount={revenueReceived} targetAmount={revenueTotal}
          descriptionLabel="recebidos de" backgroundColor="#709366" progressFillColor="#d1e2cb" />

        <MetricCard title="PROGRESSO DE DESPESAS" icon={Wallet} currentAmount={summary?.pendingExpenses ?? 0}
          targetAmount={expenseTotal} descriptionLabel="pendente de"
          backgroundColor="#506477" progressFillColor="#f5b5ab" />

        <MetricCard title="SALDO RESTANTE" icon={Wallet} currentAmount={projected} targetAmount={revenueTotal}
          descriptionLabel="sobrou de" backgroundColor="#C69B5C" progressFillColor="#1A1A1A" />
        
        <MetricCard title="SALDO ACUMULADO" icon={Wallet} currentAmount={accumulated} targetAmount={0}
          descriptionLabel={`incluindo ${brl0.format(accountsBalance)} em contas`} backgroundColor="#494034" progressFillColor="#1A1A1A" />
      </div>

      <div className="chart-row">
        <ReceitasDespesasChart revenues={revenueTotal} expenses={expenseTotal} previousSurplus={summary?.previousSurplus ?? 0} />
        <CategorySpendChart items={summary?.expenses ?? []} />
      </div>

      <ExpensesCard items={summary?.expenses ?? []} period={`${MONTH_NAMES[period.month - 1]} ${period.year}`} loading={loading} />
    </main>
  )
}
