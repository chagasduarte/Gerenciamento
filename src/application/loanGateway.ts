import type { CreateLoanInput, Loan, LoanDetail, PayInstallmentInput } from '../domain/loan'

export interface LoanGateway {
  list(): Promise<Loan[]>
  get(id: string): Promise<LoanDetail>
  create(input: CreateLoanInput): Promise<LoanDetail>
  /** Exclui o contrato, as parcelas e o histórico de pagamentos (as despesas já lançadas ficam em Lançamentos). */
  remove(id: string): Promise<void>
  pay(loanId: string, installmentId: string, input: PayInstallmentInput): Promise<LoanDetail>
}
