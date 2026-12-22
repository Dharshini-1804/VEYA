import { useCallback, useMemo, useState, type PropsWithChildren } from 'react'
import {
  createSeededFarmerStore,
  FarmerStoreError,
  readFarmerStore,
  writeFarmerStore,
} from '../services/farmerDemoStore'
import { FarmerStoreContext } from './FarmerStoreContext'

function loadInitialStore() {
  try {
    return { store: readFarmerStore(), storageError: null }
  } catch (error) {
    if (error instanceof FarmerStoreError) {
      return {
        store: createSeededFarmerStore(),
        storageError: error.message,
      }
    }

    throw error
  }
}

export function FarmerStoreProvider({ children }: PropsWithChildren) {
  const [initialStore] = useState(loadInitialStore)
  const [store, setStore] = useState(initialStore.store)
  const [storageError, setStorageError] = useState(initialStore.storageError)

  const updateStore = useCallback(
    (update: (current: typeof store) => typeof store) => {
      if (storageError) {
        return false
      }

      const nextStore = update(store)

      try {
        writeFarmerStore(nextStore)
      } catch (error) {
        if (error instanceof FarmerStoreError) {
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
    <FarmerStoreContext.Provider value={value}>
      {children}
    </FarmerStoreContext.Provider>
  )
}
