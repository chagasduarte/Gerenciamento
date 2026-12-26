import { useCallback, useEffect, useState } from 'react'
import type { DashboardGateway } from '../../application/dashboardGateway'
import { usePeriod } from '../../application/period'
import { MONTH_NAMES, type MonthSummary } from '../../domain/dashboard'
import { CategorySpendChart } from './CategorySpendChart'
import { ExpensesCard } from './ExpensesCard'
import { brl0 } from './format'
import { MetricCard } from './MetricCard'
import { MonthSelector } from './MonthSelector'
import { ReceitasDespesasChart } from './ReceitasDespesasChart'
import './dashboard.css'

const round2 = (n: number) => Math.round(n * 100) / 100

export function DashboardPage({ gateway }: { gateway: DashboardGateway }) {
  const [period, setPeriod] = usePeriod()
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
  const unavailable = summary === null

  const step = useCallback((delta: number) => {
    setPeriod(({ month, year }) => {
      const index = year * 12 + (month - 1) + delta
      return { year: Math.floor(index / 12), month: (index % 12) + 1 }
    })
  }, [setPeriod])

  const revenueTotal = summary?.monthIncome ?? 0
  // Recebido de verdade no mês: o que já foi dado como pago. Sem pendência, é o total; sem nada pago, é zero.
  const revenueReceived = round2(Math.max(0, revenueTotal - (summary?.pendingIncome ?? 0)))
  const expenseTotal = summary?.monthExpenses ?? 0
  // Pago de verdade no mês: o que não está pendente. Sobra agora = recebido − pago; sobra prevista = tudo que entra − tudo que sai.
  const expensePaid = round2(Math.max(0, expenseTotal - (summary?.pendingExpenses ?? 0)))
  const surplusNow = round2(revenueReceived - expensePaid)
  const surplusTotal = round2(revenueTotal - expenseTotal)
  // Saldo acumulado = o que sai deste mês para o próximo: a soma das sobras dos meses anteriores + a sobra prevista do mês
  // (tudo que entra − tudo que sai, inclusive o pendente) + o saldo de todas as contas.
  const accountsBalance = summary?.accountsBalance ?? 0
  const accumulated = round2((summary?.previousSurplus ?? 0) + surplusTotal + accountsBalance)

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
          <div className="dashboard-status" role="status"><span className="spinner" aria-hidden="true" />Sincronizando dados...</div>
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

      <div className="metric-row" aria-busy={loading}>
        <MetricCard primary title="SALDO ACUMULADO" currentAmount={accumulated} targetAmount={0} unavailable={unavailable}
          descriptionLabel={unavailable ? 'previsto para o próximo mês'
            : <>previsto para o próximo mês, com <span className="nowrap">{brl0.format(accountsBalance)}</span> em contas</>} />

        <MetricCard title="RECEBIMENTOS" currentAmount={revenueReceived} targetAmount={revenueTotal} unavailable={unavailable}
          descriptionLabel="recebidos de" showZeroTarget />

        <MetricCard title="PROGRESSO DE DESPESAS" currentAmount={expensePaid} targetAmount={expenseTotal} unavailable={unavailable}
          descriptionLabel="pagos de" tone="out" showZeroTarget />

        <MetricCard title="SALDO RESTANTE" currentAmount={surplusNow} targetAmount={surplusTotal} unavailable={unavailable}
          descriptionLabel="sobra prevista do mês:" showZeroTarget />
      </div>

      <ReceitasDespesasChart revenues={revenueTotal} expenses={expenseTotal} previousSurplus={summary?.previousSurplus ?? 0} unavailable={unavailable} />
      <CategorySpendChart items={summary?.expenses ?? []} unavailable={unavailable} loading={loading} />

      <ExpensesCard items={summary?.expenses ?? []} period={`${MONTH_NAMES[period.month - 1]} ${period.year}`} loading={loading} unavailable={unavailable} />
    </main>
  )
}
