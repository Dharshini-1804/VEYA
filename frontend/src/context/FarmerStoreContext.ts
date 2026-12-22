import { createContext } from 'react'
import type { FarmerDemoStore } from '../types/farmer'

export type FarmerStoreContextValue = {
  store: FarmerDemoStore
  storageError: string | null
  updateStore: (
    update: (current: FarmerDemoStore) => FarmerDemoStore,
  ) => boolean
}

export const FarmerStoreContext =
  createContext<FarmerStoreContextValue | null>(null)
