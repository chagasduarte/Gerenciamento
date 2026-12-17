import type { AgentReply, AgentTurn, AiRequest, SuggestedTransaction } from '../domain/assistant'

export interface AiGateway {
  /** Pede uma sugestão de lançamento a partir de texto e/ou foto. Não grava nada. */
  suggest(request: AiRequest): Promise<SuggestedTransaction>
  /** Pergunta ao agente: ele consulta os dados do usuário (só leitura) e pode propor um lançamento. */
  ask(message: string, history: AgentTurn[]): Promise<AgentReply>
}
