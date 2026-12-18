import type { Goal, SaveGoalInput, StartCollectionInput } from '../domain/goal'

export interface GoalGateway {
  list(): Promise<Goal[]>
  create(input: SaveGoalInput): Promise<Goal>
  update(id: string, input: SaveGoalInput): Promise<Goal>
  contribute(id: string, amount: number): Promise<Goal>
  /** Gera as saídas mensais pendentes do objetivo (ou recalcula, se já estava ativa). */
  startCollecting(id: string, input: StartCollectionInput): Promise<Goal>
  /** Remove todas as saídas pendentes do objetivo; as pagas ficam. */
  pauseCollecting(id: string): Promise<Goal>
  remove(id: string): Promise<void>
}
