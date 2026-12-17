import type { Account, Investment, NetWorth, SaveAccountInput, SaveInvestmentInput } from '../domain/wealth'

export interface WealthGateway {
  netWorth(): Promise<NetWorth>
  listAccounts(): Promise<Account[]>
  createAccount(input: SaveAccountInput): Promise<Account>
  updateAccount(id: string, input: SaveAccountInput): Promise<Account>
  removeAccount(id: string): Promise<void>
  listInvestments(): Promise<Investment[]>
  createInvestment(input: SaveInvestmentInput): Promise<Investment>
  updateInvestment(id: string, input: SaveInvestmentInput): Promise<Investment>
  removeInvestment(id: string): Promise<void>
}
