import { useContext } from 'react'
import { AdminStoreContext } from './AdminStoreContext'

export function useAdminStore() {
  const context = useContext(AdminStoreContext)

  if (!context) {
    throw new Error('useAdminStore must be used within an AdminStoreProvider.')
  }

  return context
}
