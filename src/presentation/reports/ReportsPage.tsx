import { useCallback, useEffect, useMemo, useState } from 'react'
import type { CategoryGateway } from '../../application/categoryGateway'
import { usePeriod } from '../../application/period'
import type { DashboardGateway } from '../../application/dashboardGateway'
import type { ReportGateway } from '../../application/reportGateway'
import type { Category } from '../../domain/category'
import {
  average, byCategory, evolution, groupsByMonth, intervalFor, isoLocal, parseIso, periodLabel, slices, sum,
  type Interval, type PeriodKind, type ReportItem, type ReportKind,
} from '../../domain/report'
import { IonIcon } from '../components/IonIcon'
import { brl2 } from '../dashboard/format'
import { MonthSelector } from '../dashboard/MonthSelector'
import { CashFlowCard } from './CashFlowCard'
import { DoughnutChart } from './DoughnutChart'
import { TimelineChart } from './TimelineChart'
import '../components/components.css'
import './reports.css'

const PAGE = 15
const SHORT_DATE = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' })
const PERIODS: readonly { value: PeriodKind; label: string }[] = [
  { value: 'month', label: 'Mês' },
  { value: 'year', label: 'Ano' },
  { value: 'custom', label: 'Período' },
]

const daysAgo = (n: number) => isoLocal(new Date(Date.now() - n * 86_400_000))

interface Props { gateway: ReportGateway; categoryGateway: CategoryGateway; dashboardGateway: DashboardGateway }

export function ReportsPage({ gateway, categoryGateway, dashboardGateway }: Props) {
  const [today] = useState(() => isoLocal(new Date()))
  const [kind, setKind] = useState<ReportKind>('Expense')
  const [period, setPeriod] = useState<PeriodKind>('month')
  const [{ month, year }, setPeriodYm] = usePeriod()
  const [draft, setDraft] = useState<Interval>(() => ({ from: daysAgo(29), to: isoLocal(new Date()) }))
  const [custom, setCustom] = useState<Interval>(draft)
  const [selected, setSelected] = useState<string | null>(null)
  const [limit, setLimit] = useState(PAGE)
  const [reload, setReload] = useState(0)
  const [categories, setCategories] = useState<Category[]>([])

  const interval = useMemo(() => intervalFor(period, month, year, custom), [period, month, year, custom])
  const key = `${interval.from}|${interval.to}|${reload}`
  // O resultado guarda a chave de origem: "carregando" é derivado (pedida ≠ carregada) e os dados antigos
  // continuam na tela, esmaecidos, até os novos chegarem.
  const [result, setResult] = useState<{ key: string; data: ReportItem[] | null; error: string | null } | null>(null)

  useEffect(() => {
    let cancelled = false
    gateway.transactions(interval.from, interval.to)
      .then((data) => !cancelled && setResult({ key, data, error: null }))
      .catch((e: unknown) => !cancelled && setResult({ key, data: null, error: e instanceof Error ? e.message : 'Não foi possível carregar os dados do relatório.' }))
    return () => { cancelled = true }
  }, [gateway, interval.from, interval.to, key])

  useEffect(() => {
    void categoryGateway.list().then(setCategories).catch(() => setCategories([]))
  }, [categoryGateway])

  const loading = result?.key !== key
  const error = result?.key === key ? result.error : null
  const extract = useMemo(() => result?.data ?? null, [result])
  const loadedOnce = extract !== null

  const items = useMemo(() => (extract ?? []).filter((t) => t.type === kind), [extract, kind])
  const cats = useMemo(() => byCategory(items, categories), [items, categories])
  const total = useMemo(() => sum(items), [items])
  const pending = useMemo(() => sum(items.filter((t) => t.status === 'Pending')), [items])
  const cardTotal = useMemo(() => sum(items.filter((t) => t.isCard)), [items])
  const avg = useMemo(() => average(items, period, interval, today), [items, period, interval, today])
  const biggestCategory = cats[0] ?? null
  const biggestItem = useMemo(() => items.reduce<ReportItem | null>((m, t) => (!m || t.amount > m.amount ? t : m), null), [items])
  const selectedCat = selected === null ? null : (cats.find((c) => c.key === selected) ?? null)
  const filtered = useMemo(
    () => (selected === null ? items : items.filter((t) => (t.categoryId ?? 'none') === selected)),
    [items, selected],
  )
  const visible = filtered.slice(0, limit)
  const byMonth = groupsByMonth(period, interval)
  const series = useMemo(() => evolution(filtered, interval, byMonth), [filtered, interval, byMonth])
  const hasSeries = series.values.some((v) => v > 0)
  const doughnut = useMemo(() => slices(cats), [cats])

  const isExpense = kind === 'Expense'
  const texts = isExpense
    ? { total: 'Total gasto', category: 'Maior gasto', biggest: 'Maior despesa', series: 'Gastos', noun: 'despesa' }
    : { total: 'Total recebido', category: 'Maior fonte', biggest: 'Maior receita', series: 'Receitas', noun: 'receita' }
  const label = periodLabel(period, month, year, interval)
  // O fluxo de caixa é anual: usa o ano do período em exibição (no intervalo livre, o ano em que ele termina).
  const flowYear = period === 'custom' ? Number(interval.to.slice(0, 4)) : year

  const clearSelection = useCallback(() => { setSelected(null); setLimit(PAGE) }, [])
  const toggleCategory = useCallback((k: string) => { setSelected((cur) => (cur === k ? null : k)); setLimit(PAGE) }, [])
  const refresh = useCallback(() => setReload((n) => n + 1), [])

  function changePeriod(next: PeriodKind) { if (next !== period) { setPeriod(next); clearSelection() } }
  function changeKind(next: ReportKind) { if (next !== kind) { setKind(next); clearSelection() } }
  function shiftMonth(delta: number) {
    const d = new Date(year, month - 1 + delta, 1)
    setPeriodYm({ year: d.getFullYear(), month: d.getMonth() + 1 }); clearSelection()
  }
  function applyInterval(next: Interval) { setDraft(next); setCustom(next); clearSelection() }
  function preset(days: number) { applyInterval({ from: daysAgo(days - 1), to: isoLocal(new Date()) }) }

  const draftValid = !!draft.from && !!draft.to && draft.from <= draft.to
  const draftChanged = custom.from !== draft.from || custom.to !== draft.to

  return (
    <div className="rep-wrap screen">
      <div className="rep__top-bar">
        <header className="rep__header">
          <div>
            <h1 id="rep-title">Relatórios</h1>
            <p className="rep__intro">Para onde vai e de onde vem o seu dinheiro.</p>
          </div>
          <div className="rep__controls">
            <div className="rep-tabs" role="tablist" aria-label="Tipo de período">
              {PERIODS.map((p) => (
                <button key={p.value} type="button" role="tab" aria-selected={period === p.value}
                  className={`rep-tab${period === p.value ? ' rep-tab--active' : ''}`} onClick={() => changePeriod(p.value)}>{p.label}</button>
              ))}
            </div>
            {period === 'month' && (
              <MonthSelector month={month} year={year} onMonth={(m) => { setPeriodYm((p) => ({ ...p, month: m })); clearSelection() }}
                onPrev={() => shiftMonth(-1)} onNext={() => shiftMonth(1)} />
            )}
            {period === 'year' && (
              <div className="rep-stepper" role="group" aria-label="Navegação por ano">
                <button type="button" onClick={() => { setPeriodYm((p) => ({ ...p, year: p.year - 1 })); clearSelection() }} aria-label="Ano anterior"><IonIcon name="chevron-back-outline" /></button>
                <span aria-live="polite">{year}</span>
                <button type="button" onClick={() => { setPeriodYm((p) => ({ ...p, year: p.year + 1 })); clearSelection() }} aria-label="Próximo ano"><IonIcon name="chevron-forward-outline" /></button>
              </div>
            )}
          </div>
        </header>

        {period === 'custom' && (
          <form className="rep-range" onSubmit={(e) => { e.preventDefault(); if (draftValid) applyInterval(draft) }}>
            <div className="rep-range__presets">
              {[7, 30, 90].map((d) => <button key={d} type="button" className="rep-chip" onClick={() => preset(d)}>{d} dias</button>)}
            </div>
            <div className="rep-range__fields">
              <label className="rep-field"><span>De</span>
                <input type="date" max={draft.to} value={draft.from} onChange={(e) => setDraft({ ...draft, from: e.target.value })} />
              </label>
              <label className="rep-field"><span>Até</span>
                <input type="date" min={draft.from} value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} />
              </label>
              <button type="submit" className="rep-apply" disabled={!draftValid || !draftChanged}>Aplicar</button>
            </div>
            {!draftValid && <p className="rep-range__error" role="alert">A data inicial precisa ser anterior à final.</p>}
          </form>
        )}
      </div>

      <section className="rep" aria-labelledby="rep-title" aria-busy={loading}>
        <div className="rep-segment" role="tablist" aria-label="Tipo de lançamento">
          {([['Expense', 'Despesas'], ['Income', 'Receitas']] as const).map(([value, text]) => (
            <button key={value} type="button" role="tab" aria-selected={kind === value}
              className={`rep-segment__button${kind === value ? ' rep-segment__button--active' : ''}`} onClick={() => changeKind(value)}>{text}</button>
          ))}
        </div>

        {error && (
          <div className="rep-error" role="alert">
            <IonIcon name="alert-circle-outline" />
            <span>{error}</span>
            <button type="button" className="rep-link" onClick={refresh}><IonIcon name="refresh-outline" /> Tentar novamente</button>
          </div>
        )}

        {!loadedOnce && loading && (
          <>
            <div className="rep-skeleton" aria-hidden="true">
              <div className="rep-skeleton__block rep-skeleton__block--hero" />
              <div className="rep-skeleton__row"><div className="rep-skeleton__block" /><div className="rep-skeleton__block" /><div className="rep-skeleton__block" /></div>
              <div className="rep-skeleton__block rep-skeleton__block--chart" />
            </div>
            <span className="sr-only" role="status">Carregando relatório…</span>
          </>
        )}

        {loadedOnce && (
          <div className={`rep__body${loading ? ' rep__body--updating' : ''}`}>
            {loading && <div className="rep-updating" role="status"><span className="spinner" /><span>Atualizando…</span></div>}

            {items.length === 0 ? (
              <>
                <div className="rep-empty">
                  <IonIcon name="receipt-outline" />
                  <h2>Nenhuma {texts.noun} em {label}</h2>
                  <p>Escolha outro período ou alterne entre despesas e receitas.</p>
                </div>
                <CashFlowCard gateway={dashboardGateway} year={flowYear} />
              </>
            ) : (
              <>
                <section className="rep-summary" aria-label="Resumo do período">
                  <article className={`rep-hero${isExpense ? '' : ' rep-hero--income'}`}>
                    <span className="rep-hero__label">{texts.total} · {label}</span>
                    <strong className="rep-hero__value">{brl2.format(total)}</strong>
                    {isExpense && <span className="rep-hint">Inclui {brl2.format(cardTotal)} de cartão, pelo vencimento da fatura.</span>}
                    <span className="rep-hint">
                      {items.length} lançamento{items.length === 1 ? '' : 's'}
                      {pending > 0 && <> · <span className="rep-pending">{brl2.format(pending)} pendente</span></>}
                    </span>
                  </article>

                  <div className="rep-kpis">
                    <article className="rep-kpi">
                      <span className="rep-kpi__label">Média por {avg.unit}</span>
                      <strong className="rep-kpi__value">{brl2.format(avg.value)}</strong>
                    </article>
                    {biggestCategory && (
                      <button type="button" className="rep-kpi rep-kpi--action" onClick={() => toggleCategory(biggestCategory.key)}
                        aria-label={`${texts.category}: ${biggestCategory.name}. Toque para filtrar.`}>
                        <span className="rep-kpi__label">{texts.category}</span>
                        <strong className="rep-kpi__value rep-kpi__value--text">
                          <span className="rep-dot" style={{ background: biggestCategory.color }} aria-hidden="true" />
                          {biggestCategory.name}
                        </strong>
                        <span className="rep-kpi__hint">{biggestCategory.percent.toFixed(0)}% do total</span>
                      </button>
                    )}
                    {biggestItem && (
                      <article className="rep-kpi">
                        <span className="rep-kpi__label">{texts.biggest}</span>
                        <strong className="rep-kpi__value">{brl2.format(biggestItem.amount)}</strong>
                        <span className="rep-kpi__hint rep-kpi__hint--truncate" title={biggestItem.description}>{biggestItem.description}</span>
                      </article>
                    )}
                  </div>
                </section>

                <CashFlowCard gateway={dashboardGateway} year={flowYear} />

                {selectedCat && (
                  <div className="rep-filter" role="status">
                    <span className="rep-dot" style={{ background: selectedCat.color }} aria-hidden="true" />
                    <span>Filtrando por <strong>{selectedCat.name}</strong></span>
                    <button type="button" className="rep-filter__clear" onClick={clearSelection} aria-label="Remover filtro de categoria"><IonIcon name="close-outline" /></button>
                  </div>
                )}

                <div className="rep-grid">
                  <section className="rep-card" aria-labelledby="cat-title">
                    <header className="rep-card__header">
                      <div><h2 id="cat-title" className="rep-card__title">Por categoria</h2><p className="rep-card__subtitle">Toque em uma categoria para filtrar</p></div>
                    </header>

                    <div className="rep-doughnut">
                      <DoughnutChart slices={doughnut} total={total} onSelect={toggleCategory}
                        ariaLabel={`Distribuição de ${texts.series.toLowerCase()} por categoria`} />
                      <div className="rep-doughnut__center" aria-hidden="true">
                        {selectedCat ? (
                          <><span>{selectedCat.percent.toFixed(0)}%</span><strong>{brl2.format(selectedCat.total)}</strong></>
                        ) : (
                          <><span>{cats.length} categoria{cats.length === 1 ? '' : 's'}</span><strong>{brl2.format(total)}</strong></>
                        )}
                      </div>
                    </div>

                    <ul className="rep-cats">
                      {cats.map((cat) => {
                        const isSelected = selected === cat.key
                        return (
                          <li key={cat.key} className={`rep-cat${isSelected ? ' rep-cat--selected' : ''}${selected !== null && !isSelected ? ' rep-cat--dim' : ''}`}>
                            <button type="button" className="rep-cat__btn" aria-pressed={isSelected}
                              aria-expanded={cat.subcategories.length > 1 ? isSelected : undefined} onClick={() => toggleCategory(cat.key)}>
                              <span className="rep-cat__icon" style={{ color: cat.color }}><IonIcon name={cat.icon} /></span>
                              <span className="rep-cat__info">
                                <span className="rep-cat__line"><span className="rep-cat__name">{cat.name}</span><span className="rep-cat__value">{brl2.format(cat.total)}</span></span>
                                <span className="barra barra--thin" aria-hidden="true"><span style={{ width: `${cat.percent}%`, color: cat.color }} /></span>
                                <span className="rep-cat__meta">{cat.percent.toFixed(1)}% · {cat.count} lançamento{cat.count === 1 ? '' : 's'}</span>
                              </span>
                              {cat.subcategories.length > 1 && <IonIcon name="chevron-down-outline" className="rep-cat__chevron" />}
                            </button>
                            {isSelected && cat.subcategories.length > 1 && (
                              <ul className="rep-subs">
                                {cat.subcategories.map((s) => (
                                  <li key={s.name} className="rep-sub"><span className="rep-sub__name">{s.name}</span>
                                    <span className="rep-sub__value">{brl2.format(s.total)}<small>{s.percent.toFixed(0)}%</small></span></li>
                                ))}
                              </ul>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  </section>

                  <div className="rep-column">
                    <section className="rep-card" aria-labelledby="evo-title">
                      <header className="rep-card__header">
                        <div>
                          <h2 id="evo-title" className="rep-card__title">Evolução {byMonth ? 'mensal' : 'diária'}</h2>
                          <p className="rep-card__subtitle">{selectedCat?.name ?? `Todas as ${isExpense ? 'despesas' : 'receitas'}`}</p>
                        </div>
                      </header>
                      {hasSeries ? (
                        <div className="rep-timeline">
                          <TimelineChart labels={series.labels} values={series.values} kind={kind} seriesName={texts.series}
                            ariaLabel={`Evolução de ${texts.series.toLowerCase()} no período`} />
                        </div>
                      ) : (
                        <div className="rep-empty-chart"><IonIcon name="bar-chart-outline" /><p>Sem valores para exibir neste período.</p></div>
                      )}
                    </section>

                    <section className="rep-card" aria-labelledby="lanc-title">
                      <header className="rep-card__header">
                        <h2 id="lanc-title" className="rep-card__title">Lançamentos</h2>
                        <span className="rep-card__badge">{filtered.length}</span>
                      </header>
                      <ul className="rep-txs">
                        {visible.map((t) => (
                          <li key={t.id} className="rep-tx">
                            <span className={`rep-tx__icon${t.type === 'Income' ? ' rep-tx__icon--income' : ''}`} aria-hidden="true">
                              <IonIcon name={t.type === 'Income' ? 'trending-up-outline' : t.isCard ? 'card-outline' : 'trending-down-outline'} />
                            </span>
                            <span className="rep-tx__info">
                              <span className="rep-tx__desc">{t.description}</span>
                              <span className="rep-tx__meta">
                                {SHORT_DATE.format(parseIso(t.date))} · {t.subcategory || t.category || 'Sem categoria'}{t.isCard && ' · Cartão'}
                              </span>
                            </span>
                            <span className="rep-tx__right">
                              <span className={`rep-tx__value${t.type === 'Income' ? ' rep-tx__value--income' : ''}`}>{t.type === 'Income' ? '+' : '−'}{brl2.format(t.amount)}</span>
                              {t.status !== 'Paid' && <span className="rep-tx__pending">Pendente</span>}
                            </span>
                          </li>
                        ))}
                      </ul>
                      {filtered.length > visible.length && (
                        <button type="button" className="rep-more" onClick={() => setLimit((l) => l + PAGE * 2)}>
                          Mostrar mais ({filtered.length - visible.length} restantes)
                        </button>
                      )}
                    </section>
                  </div>
                </div>
              </>
            )}

          </div>
        )}
      </section>
    </div>
  )
}
