export type CategoryType = 'Expense' | 'Income'

export interface Subcategory {
  id: string
  categoryId: string
  name: string
  color: string
  icon: string
  isSystem: boolean
}

export type CategoryPriority = 'Essential' | 'Important' | 'Superfluous'

export const PRIORITY_LABEL: Record<CategoryPriority, string> = {
  Essential: 'Essencial', Important: 'Importante', Superfluous: 'Supérflua',
}

export interface Category {
  id: string
  name: string
  type: CategoryType
  color: string
  icon: string
  isSystem: boolean
  subcategories: Subcategory[]
  /** Quão necessário é gastar aqui; base do parecer de gastos. Nula = não definida. */
  priority?: CategoryPriority | null
}

export interface CategoryInput {
  name: string
  type: CategoryType
  color: string
  icon: string
  priority?: CategoryPriority | null
}

export interface SubcategoryInput {
  name: string
  color: string
  icon: string
}

export const DEFAULT_COLOR = '#3880ff'
export const INCOME_COLOR = '#2dd36f'
