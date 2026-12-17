import type { AiRequest, SuggestedTransaction } from '../domain/assistant'

export interface AiGateway {
  /** Pede uma sugestão de lançamento a partir de texto e/ou foto. Não grava nada. */
  suggest(request: AiRequest): Promise<SuggestedTransaction>
}
