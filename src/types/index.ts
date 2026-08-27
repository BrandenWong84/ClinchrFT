export interface Transaction {
  id: string
  accountId?: string
  categoryId?: string
  subCategoryId?: string
  subCategory?: SubCategory
  amountCents: number
  memo?: string
  date: string // ISO date
}

export interface Account {
  id: string
  name: string
}

export type AccountCreate = {
  name: string
  notes?: string
}

export type AccountUpdate = {
  id: string
  name?: string
  notes?: string | null
}

export interface Category {
  id: string
  name: string
}

export type CategoryCreate = {
  name: string
  parentId?: string | null
  notes?: string
}

export type CategoryUpdate = {
  id: string
  name?: string
  parentId?: string | null
  notes?: string | null
}

export interface SubCategory {
  id: string
  categoryId: string
  name: string
}

export type SubCategoryCreate = {
  categoryId: string
  name: string
  notes?: string
}

export type SubCategoryUpdate = {
  id: string
  categoryId?: string
  name?: string
  notes?: string | null
}
