import type { ExpenseAdvice } from '../domain/advice'
import type { CreateTransactionInput, MonthTransactions, Transaction, UpdateTransactionInput } from '../domain/transaction'

export interface TransactionGateway {
  listMonth(year: number, month: number): Promise<MonthTransactions>
  create(input: CreateTransactionInput): Promise<Transaction[]>
  update(id: string, input: UpdateTransactionInput): Promise<void>
  /** Baixa o lançamento; `amount` é o valor realmente pago/recebido (omitido, vale o programado). */
  /** Com `leaveRemainderPending`, um valor menor que o programado paga só ele e deixa o restante como novo lançamento pendente. */
  /** `paymentDate` (yyyy-MM-dd) é o dia em que o pagamento foi feito; omitido, vale hoje. */
  settle(id: string, amount?: number, leaveRemainderPending?: boolean, paymentDate?: string): Promise<void>
  /** Pula esta ocorrência de uma série mensal; as próximas continuam. */
  skip(id: string): Promise<void>
  /** Parecer sobre uma despesa lançada: cabe no mês? é prioritária? */
  advice(id: string): Promise<ExpenseAdvice>
  remove(id: string): Promise<void>
}
