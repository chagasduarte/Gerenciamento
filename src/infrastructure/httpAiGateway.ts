import { ApiError } from '../application/authGateway'
import type { AiGateway } from '../application/aiGateway'
import type { SuggestedTransaction } from '../domain/assistant'

export const httpAiGateway: AiGateway = {
  async suggest(request) {
    const res = await fetch('/api/ai/chat', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: request.message ?? null, base64Image: request.base64Image ?? null }),
    })
    if (res.ok) return (await res.json()) as SuggestedTransaction
    if (res.status === 401) throw new ApiError('Sessão expirada. Entre novamente.')
    const body = await res.json().catch(() => null)
    throw new ApiError(body?.error ?? (res.status === 413
      ? 'A foto é grande demais. Tente uma foto mais próxima do recibo.'
      : 'O assistente não conseguiu responder agora. Tente novamente.'))
  },
}
