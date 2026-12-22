import { createContext } from 'react'
import type { CustomerDemoStore } from '../types/customer'

export type CustomerStoreContextValue = {
  store: CustomerDemoStore
  storageError: string | null
  updateStore: (
    update: (current: CustomerDemoStore) => CustomerDemoStore,
  ) => boolean
}

export const CustomerStoreContext =
  createContext<CustomerStoreContextValue | null>(null)
