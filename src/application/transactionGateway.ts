import type { ExpenseAdvice } from '../domain/advice'
import type { CreateTransactionInput, MonthTransactions, Transaction, UpdateTransactionInput } from '../domain/transaction'

export interface TransactionGateway {
  listMonth(year: number, month: number): Promise<MonthTransactions>
  create(input: CreateTransactionInput): Promise<Transaction[]>
  update(id: string, input: UpdateTransactionInput): Promise<void>
  settle(id: string): Promise<void>
  /** Pula esta ocorrência de uma série mensal; as próximas continuam. */
  skip(id: string): Promise<void>
  /** Parecer sobre uma despesa lançada: cabe no mês? é prioritária? */
  advice(id: string): Promise<ExpenseAdvice>
  remove(id: string): Promise<void>
}
