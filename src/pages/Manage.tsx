import React from 'react'
import AccountList from '../components/AccountList'
import CategoryList from '../components/CategoryList'

export default function ManagePage() {
  return (
    <div>
      <h1>Manage</h1>
      <AccountList />
      <hr />
      <CategoryList />
    </div>
  )
}
