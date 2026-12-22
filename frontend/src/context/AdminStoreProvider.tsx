import { useCallback, useMemo, useState, type PropsWithChildren } from 'react'
import {
  AdminStoreError,
  createSeededAdminStore,
  readAdminStore,
  writeAdminStore,
} from '../services/adminDemoStore'
import { AdminStoreContext } from './AdminStoreContext'

function loadInitialStore() {
  try {
    return { store: readAdminStore(), storageError: null }
  } catch (error) {
    if (error instanceof AdminStoreError) {
      return {
        store: createSeededAdminStore(),
        storageError: error.message,
      }
    }

    throw error
  }
}

export function AdminStoreProvider({ children }: PropsWithChildren) {
  const [initialStore] = useState(loadInitialStore)
  const [store, setStore] = useState(initialStore.store)
  const [storageError, setStorageError] = useState(initialStore.storageError)

  const updateStore = useCallback(
    (update: (current: typeof store) => typeof store) => {
      if (storageError) return false

      const nextStore = update(store)

      try {
        writeAdminStore(nextStore)
      } catch (error) {
        if (error instanceof AdminStoreError) {
          setStorageError(error.message)
          return false
        }

        throw error
      }

      setStore(nextStore)
      return true
    },
    [storageError, store],
  )

  const value = useMemo(
    () => ({ store, storageError, updateStore }),
    [store, storageError, updateStore],
  )

  return (
    <AdminStoreContext.Provider value={value}>
      {children}
    </AdminStoreContext.Provider>
  )
}
