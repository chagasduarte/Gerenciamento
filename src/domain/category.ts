export type CategoryType = 'Expense' | 'Income'

export interface Subcategory {
  id: string
  categoryId: string
  name: string
  color: string
  icon: string
  isSystem: boolean
}

export interface Category {
  id: string
  name: string
  type: CategoryType
  color: string
  icon: string
  isSystem: boolean
  subcategories: Subcategory[]
}

export interface CategoryInput {
  name: string
  type: CategoryType
  color: string
  icon: string
}

export interface SubcategoryInput {
  name: string
  color: string
  icon: string
}

export const DEFAULT_COLOR = '#3880ff'
export const INCOME_COLOR = '#2dd36f'
