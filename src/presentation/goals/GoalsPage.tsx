import { useCallback, useEffect, useMemo, useState } from 'react'
import type { GoalGateway } from '../../application/goalGateway'
import { barWidth, dayMonth, goalStatus, monthYear, sortGoals, totals, type Goal, type SaveGoalInput } from '../../domain/goal'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { IonIcon } from '../components/IonIcon'
import { Toast, type ToastMessage } from '../components/Toast'
import { brl2 } from '../dashboard/format'
import { CollectionModal } from './CollectionModal'
import { ContributeModal } from './ContributeModal'
import { GoalFormModal } from './GoalFormModal'
import '../components/components.css'
import './goals.css'

const int = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })

export function GoalsPage({ gateway }: { gateway: GoalGateway }) {
  const [reload, setReload] = useState(0)
  // O resultado guarda a requisição de origem: "carregando" é derivado (pedida ≠ carregada).
  const [result, setResult] = useState<{ n: number; data: Goal[] | null; error: string | null } | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Goal | null>(null)
  const [contributing, setContributing] = useState<Goal | null>(null)
  const [deleting, setDeleting] = useState<Goal | null>(null)
  const [collecting, setCollecting] = useState<Goal | null>(null)
  const [pausing, setPausing] = useState<Goal | null>(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [toast, setToast] = useState<ToastMessage | null>(null)

  useEffect(() => {
    let cancelled = false
    gateway.list()
      .then((data) => !cancelled && setResult({ n: reload, data, error: null }))
      .catch((e: unknown) => !cancelled && setResult({ n: reload, data: null, error: e instanceof Error ? e.message : 'Erro inesperado.' }))
    return () => { cancelled = true }
  }, [gateway, reload])

  const refresh = useCallback(() => setReload((n) => n + 1), [])
  const goals = result?.data ?? null
  const error = result?.n === reload ? result.error : null
  const loading = result?.n !== reload && !goals
  const sorted = useMemo(() => (goals ? sortGoals(goals) : []), [goals])
  const sum = useMemo(() => totals(goals ?? []), [goals])

  const message = (e: unknown) => (e instanceof Error ? e.message : 'Não foi possível concluir a operação.')

  function openNew() { setEditing(null); setFormError(null); setFormOpen(true) }
  function openEdit(g: Goal) { setEditing(g); setFormError(null); setFormOpen(true) }
  function closeForm() { setFormOpen(false); setEditing(null) }

  async function save(input: SaveGoalInput) {
    setSaving(true)
    setFormError(null)
    try {
      if (editing) await gateway.update(editing.id, input)
      else await gateway.create(input)
      setToast({ text: editing ? 'Objetivo atualizado.' : 'Objetivo criado.', tone: 'success' })
      closeForm()
      refresh()
    } catch (e) {
      setFormError(message(e))
    } finally {
      setSaving(false)
    }
  }

  async function contribute(amount: number) {
    if (!contributing) return
    setSaving(true)
    setFormError(null)
    try {
      const updated = await gateway.contribute(contributing.id, amount)
      setToast({
        text: updated.progressPercent >= 100 ? `Parabéns! Você atingiu o objetivo "${contributing.name}".` : 'Valor guardado registrado.',
        tone: 'success',
      })
      setContributing(null)
      refresh()
    } catch (e) {
      setFormError(message(e))
    } finally {
      setSaving(false)
    }
  }

  async function startCollecting(amount: number, day: number) {
    if (!collecting) return
    setSaving(true)
    setFormError(null)
    try {
      const updated = await gateway.startCollecting(collecting.id, { amount, day })
      setToast({ text: `Arrecadação iniciada: ${updated.pendingCount} saídas criadas em Lançamentos.`, tone: 'success' })
      setCollecting(null)
      refresh()
    } catch (e) {
      setFormError(message(e))
    } finally {
      setSaving(false)
    }
  }

  async function confirmPause() {
    const goal = pausing
    setPausing(null)
    if (!goal) return
    try {
      await gateway.pauseCollecting(goal.id)
      setToast({ text: 'Arrecadação pausada. As saídas pendentes foram removidas.', tone: 'success' })
      refresh()
    } catch (e) {
      setToast({ text: message(e), tone: 'danger' })
    }
  }

  async function confirmDelete() {
    const goal = deleting
    setDeleting(null)
    if (!goal) return
    try {
      await gateway.remove(goal.id)
      setToast({ text: 'Objetivo excluído.', tone: 'success' })
      refresh()
    } catch (e) {
      setToast({ text: message(e), tone: 'danger' })
    }
  }

  return (
    <div className="goals-wrap screen">
      <div className="goals__top-bar">
        <header className="goals__header">
          <div>
            <h1 id="goals-title">Objetivos</h1>
            <p className="goals__intro">Metas financeiras e quanto falta para chegar lá.</p>
          </div>
          <button type="button" className="goals__add-btn" onClick={openNew}>
            <IonIcon name="add-outline" /><span>Novo objetivo</span>
          </button>
        </header>
      </div>

      <section className="goals" aria-labelledby="goals-title">
        {goals && goals.length > 0 && (
          <article className="goals-total" aria-label="Resumo dos objetivos">
            <div><span>Total guardado</span><strong>{brl2.format(sum.saved)}</strong></div>
            <div className="goals-total__right"><span>Soma das metas</span><strong>{brl2.format(sum.target)}</strong></div>
          </article>
        )}

        {loading && <div className="goals__state" role="status"><span className="spinner" /><span>Carregando objetivos...</span></div>}

        {error && !goals && (
          <div className="goals__state goals__state--error" role="alert">
            <IonIcon name="alert-circle-outline" />
            <span>Não foi possível carregar os objetivos. {error}</span>
            <button type="button" className="btn btn--outline btn--small" onClick={refresh}>Tentar novamente</button>
          </div>
        )}

        {goals && goals.length === 0 && (
          <div className="goals__state">
            <IonIcon name="flag-outline" />
            <span>Você ainda não tem objetivos. Que tal começar uma reserva de emergência?</span>
            <button type="button" className="btn btn--primary btn--small" onClick={openNew}>Criar objetivo</button>
          </div>
        )}

        {sorted.length > 0 && (
          <ul className="goals__list">
            {sorted.map((g) => (
              <GoalCard key={g.id} goal={g} onEdit={() => openEdit(g)} onDelete={() => setDeleting(g)}
                onContribute={() => { setFormError(null); setContributing(g) }}
                onCollect={() => { setFormError(null); setCollecting(g) }} onPause={() => setPausing(g)} />
            ))}
          </ul>
        )}
      </section>

      <button type="button" className="screen-fab goals__fab" aria-label="Novo objetivo" onClick={openNew}>
        <IonIcon name="add-outline" />
      </button>

      <GoalFormModal open={formOpen} editing={editing} saving={saving} error={formError} onSave={(i) => void save(i)} onClose={closeForm} />
      <ContributeModal goal={contributing} saving={saving} error={formError} onConfirm={(a) => void contribute(a)} onClose={() => setContributing(null)} />
      <CollectionModal goal={collecting} saving={saving} error={formError} onConfirm={(a, d) => void startCollecting(a, d)} onClose={() => setCollecting(null)} />
      <ConfirmDialog open={pausing !== null} title="Pausar arrecadação?" cancelLabel="Voltar" confirmLabel="Pausar"
        message={pausing ? `As ${pausing.pendingCount} saídas pendentes de "${pausing.name}" serão removidas de Lançamentos. O que já foi pago continua guardado.` : ''}
        onConfirm={() => void confirmPause()} onCancel={() => setPausing(null)} />
      <ConfirmDialog open={deleting !== null} title="Excluir objetivo?" cancelLabel="Voltar"
        message={deleting ? `"${deleting.name}" e o histórico de quanto foi guardado serão removidos.` : ''}
        onConfirm={() => void confirmDelete()} onCancel={() => setDeleting(null)} />
      <Toast toast={toast} onDone={() => setToast(null)} />
    </div>
  )
}

function GoalCard({ goal: g, onEdit, onDelete, onContribute, onCollect, onPause }: {
  goal: Goal; onEdit(): void; onDelete(): void; onContribute(): void; onCollect(): void; onPause(): void
}) {
  const status = goalStatus(g)
  return (
    <li className="goal" data-status={status}>
      <div className="goal__top">
        <div className="goal__title">
          <h2>{g.name}</h2>
          <span className="goal__type">{g.type}</span>
        </div>
        <div className="goal__actions">
          <button type="button" className="icon-btn" aria-label={`Editar ${g.name}`} onClick={onEdit}><IonIcon name="create-outline" /></button>
          <button type="button" className="icon-btn icon-btn--danger" aria-label={`Excluir ${g.name}`} onClick={onDelete}><IonIcon name="trash-outline" /></button>
        </div>
      </div>

      <p className="goal__values"><strong>{brl2.format(g.savedAmount)}</strong> de {brl2.format(g.targetAmount)}</p>

      <div className="barra" role="progressbar" aria-label={`Progresso de ${g.name}`} aria-valuemin={0} aria-valuemax={100}
        aria-valuenow={Math.round(barWidth(g.progressPercent))}>
        <span style={{ width: `${barWidth(g.progressPercent)}%` }} />
      </div>

      <p className="goal__status">
        {status === 'done' && <><IonIcon name="trophy-outline" /> Objetivo atingido ({int.format(g.progressPercent)}%)</>}
        {status === 'overdue' && <>Prazo encerrado em {monthYear(g.deadline)}. Faltam {brl2.format(g.remainingAmount)}.</>}
        {(status === 'on-track' || status === 'below') && (
          <>{int.format(g.progressPercent)}% · faltam {brl2.format(g.remainingAmount)} até {monthYear(g.deadline)} ({g.monthsRemaining} {g.monthsRemaining === 1 ? 'mês' : 'meses'})</>
        )}
      </p>

      {(status === 'on-track' || status === 'below') && (
        <p className="goal__pace">
          Precisa guardar <strong>{brl2.format(g.monthlyNeeded ?? 0)}/mês</strong>.{' '}
          Seu plano de {brl2.format(g.monthlyPlan)}/mês {status === 'below' ? 'não é suficiente.' : 'está no ritmo.'}
        </p>
      )}

      {g.collecting && (
        <p className="goal__collecting" role="status">
          <IonIcon name="repeat-outline" /> Arrecadando <strong>{brl2.format(g.collectingAmount)}/mês</strong>
          {g.nextDueDate && <> · próxima em <strong>{dayMonth(g.nextDueDate)}</strong></>} · {g.pendingCount} {g.pendingCount === 1 ? 'saída pendente' : 'saídas pendentes'}
        </p>
      )}

      {status !== 'done' && (
        <div className="goal__buttons">
          {g.collecting
            ? <button type="button" className="btn btn--outline btn--small goal__pause" onClick={onPause}><IonIcon name="pause-outline" /> Pausar</button>
            : status !== 'overdue' && <button type="button" className="btn btn--success btn--small" onClick={onCollect}><IonIcon name="play-outline" /> Iniciar arrecadação</button>}
          {g.collecting && <button type="button" className="btn btn--outline btn--small" onClick={onCollect}>Recalcular</button>}
          <button type="button" className="btn btn--outline btn--small goal__save" onClick={onContribute}>
            <IonIcon name="add-outline" /> Guardar dinheiro
          </button>
        </div>
      )}
    </li>
  )
}
