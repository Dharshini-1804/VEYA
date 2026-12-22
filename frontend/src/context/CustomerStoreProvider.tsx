import { useCallback, useMemo, useState, type PropsWithChildren } from 'react'
import {
  createEmptyCustomerStore,
  CustomerStoreError,
  readCustomerStore,
  writeCustomerStore,
} from '../services/customerDemoStore'
import { CustomerStoreContext } from './CustomerStoreContext'

function loadInitialStore() {
  try {
    return { store: readCustomerStore(), storageError: null }
  } catch (error) {
    if (error instanceof CustomerStoreError) {
      return {
        store: createEmptyCustomerStore(),
        storageError: error.message,
      }
    }

    throw error
  }
}

export function CustomerStoreProvider({ children }: PropsWithChildren) {
  const [initialStore] = useState(loadInitialStore)
  const [store, setStore] = useState(initialStore.store)
  const [storageError, setStorageError] = useState(
    initialStore.storageError,
  )

  const updateStore = useCallback(
    (update: (current: typeof store) => typeof store) => {
      if (storageError) {
        return false
      }

      const nextStore = update(store)

      try {
        writeCustomerStore(nextStore)
      } catch (error) {
        if (error instanceof CustomerStoreError) {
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
    <CustomerStoreContext.Provider value={value}>
      {children}
    </CustomerStoreContext.Provider>
  )
}
