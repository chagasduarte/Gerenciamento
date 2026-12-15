import type { Goal, SaveGoalInput } from '../domain/goal'

export interface GoalGateway {
  list(): Promise<Goal[]>
  create(input: SaveGoalInput): Promise<Goal>
  update(id: string, input: SaveGoalInput): Promise<Goal>
  contribute(id: string, amount: number): Promise<Goal>
  remove(id: string): Promise<void>
}
