import { ApiError } from '../application/authGateway'
import type { AiGateway } from '../application/aiGateway'
import type { AgentReply, SuggestedTransaction } from '../domain/assistant'

async function post<T>(url: string, payload: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (res.ok) return (await res.json()) as T
  if (res.status === 401) throw new ApiError('Sessão expirada. Entre novamente.')
  const body = await res.json().catch(() => null)
  throw new ApiError(body?.error ?? (res.status === 413
    ? 'A foto é grande demais. Tente uma foto mais próxima do recibo.'
    : 'O assistente não conseguiu responder agora. Tente novamente.'))
}

export const httpAiGateway: AiGateway = {
  suggest: (request) => post<SuggestedTransaction>('/api/ai/chat', { message: request.message ?? null, base64Image: request.base64Image ?? null }),
  ask: (message, history) => post<AgentReply>('/api/ai/agent', { message, history }),
}
