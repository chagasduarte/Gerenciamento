import type { Category, CategoryInput, Subcategory, SubcategoryInput } from '../domain/category'

export interface CategoryGateway {
  list(): Promise<Category[]>
  create(input: CategoryInput): Promise<Category>
  update(id: string, input: CategoryInput): Promise<Category>
  remove(id: string): Promise<void>
  createSubcategory(categoryId: string, input: SubcategoryInput): Promise<Subcategory>
  updateSubcategory(id: string, input: SubcategoryInput): Promise<Subcategory>
  removeSubcategory(id: string): Promise<void>
}
