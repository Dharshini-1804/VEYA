import { createContext } from 'react'
import type { AdminDemoStore } from '../types/admin'

export type AdminStoreContextValue = {
  store: AdminDemoStore
  storageError: string | null
  updateStore: (
    update: (current: AdminDemoStore) => AdminDemoStore,
  ) => boolean
}

export const AdminStoreContext =
  createContext<AdminStoreContextValue | null>(null)
