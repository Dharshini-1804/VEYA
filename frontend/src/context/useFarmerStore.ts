import { useContext } from 'react'
import { FarmerStoreContext } from './FarmerStoreContext'

export function useFarmerStore() {
  const context = useContext(FarmerStoreContext)

  if (!context) {
    throw new Error('useFarmerStore must be used within a FarmerStoreProvider.')
  }

  return context
}
