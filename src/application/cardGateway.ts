import type { Card, CardInput } from '../domain/card'

export interface CardGateway {
  list(): Promise<Card[]>
  create(input: CardInput): Promise<Card>
  update(id: string, input: CardInput): Promise<Card>
}
