import React from 'react'
import type { Transaction } from '../types/index'
import { centsToDollars } from '../lib/money'

type Props = {
  transactions: Transaction[]
  accountsMap?: Record<string,string>
  categoriesMap?: Record<string,string>
  subcategoriesMap?: Record<string,string>
  onEdit: (t: Transaction) => void
  onDelete: (id: string) => void
}

export default function TransactionList({ transactions, accountsMap = {}, categoriesMap = {}, subcategoriesMap = {}, onEdit, onDelete }: Props) {
  if (!transactions.length) return <div>No transactions</div>
  return (
    <table className="table-full">
      <thead>
        <tr><th>Date</th><th>Account</th><th>Category</th><th>Sub-Category</th><th>Memo</th><th>Amount</th><th></th></tr>
      </thead>
      <tbody>
        {transactions.map(t => (
          <tr key={t.id}>
            <td>{t.date}</td>
            <td>{t.accountId ? (accountsMap[t.accountId] ?? 'Unassigned / Deleted') : 'Unassigned / Deleted'}</td>
            <td>{t.categoryId ? (categoriesMap[t.categoryId] ?? 'Unassigned / Deleted') : 'Unassigned / Deleted'}</td>
            <td>{
              // Prefer a nested `subCategory` object if present (from newer backends),
              // otherwise fall back to looking up by `subCategoryId` in the provided map.
              (t.subCategory && t.subCategory.name) ? t.subCategory.name : (t.subCategoryId ? (subcategoriesMap[t.subCategoryId] ?? '') : '')
            }</td>
            <td>{t.memo}</td>
            <td className="text-right">{centsToDollars(t.amountCents)}</td>
            <td>
              <button className="btn" onClick={() => onEdit(t)}>Edit</button>
              <button className="btn ml-8" onClick={() => onDelete(t.id)}>Delete</button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
