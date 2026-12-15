import type { CreateLoanInput, Loan, LoanDetail, PayInstallmentInput } from '../domain/loan'

export interface LoanGateway {
  list(): Promise<Loan[]>
  get(id: string): Promise<LoanDetail>
  create(input: CreateLoanInput): Promise<LoanDetail>
  pay(loanId: string, installmentId: string, input: PayInstallmentInput): Promise<LoanDetail>
}
