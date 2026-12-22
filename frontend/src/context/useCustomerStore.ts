import { useContext } from 'react'
import { CustomerStoreContext } from './CustomerStoreContext'

export function useCustomerStore() {
  const context = useContext(CustomerStoreContext)

  if (!context) {
    throw new Error(
      'useCustomerStore must be used within a CustomerStoreProvider.',
    )
  }

  return context
}
