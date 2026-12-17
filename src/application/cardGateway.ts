import type { Card, CardInput, CardInvoice, PurchaseInput } from '../domain/card'

export interface CardGateway {
  list(): Promise<Card[]>
  create(input: CardInput): Promise<Card>
  update(id: string, input: CardInput): Promise<Card>
  /** Cartão com a fatura do mês (itens, status e datas). */
  invoice(cardId: string, year: number, month: number): Promise<CardInvoice>
  /** Quita as parcelas pendentes da fatura do mês. */
  payInvoice(cardId: string, year: number, month: number): Promise<void>
  /** Lança uma compra (à vista ou parcelada) no cartão. */
  createPurchase(cardId: string, input: PurchaseInput): Promise<void>
  /** Descrição e categoria valem para a compra toda; o valor, só para esta parcela. */
  updatePurchase(itemId: string, input: PurchaseInput): Promise<void>
  /** Exclui a compra inteira, com todas as parcelas. */
  deletePurchase(itemId: string): Promise<void>
}
