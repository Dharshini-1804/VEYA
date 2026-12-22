import { useEffect, useState, type FormEvent } from 'react'
import FarmerPageTitle from '../../components/farmer/FarmerPageTitle'
import { useAuth } from '../../context/useAuth'
import { useFarmerStore } from '../../context/useFarmerStore'
import { useLanguage } from '../../i18n/useLanguage'
import { ApiError } from '../../services/apiClient'
import type { ApiProduct } from '../../services/apiTypes'

function ManageStockPage() {
  const { user } = useAuth()
  return user?.role === 'farmer' ? <LiveManageStockPage /> : <DemoManageStockPage />
}

function DemoManageStockPage() {
  const { store, storageError, updateStore } = useFarmerStore()
  const { t } = useLanguage()
  const [message, setMessage] = useState('')

  function saveQuantity(event: FormEvent<HTMLFormElement>, slug: string) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const quantity = Number(formData.get('quantity'))

    if (!Number.isInteger(quantity) || quantity < 0) {
      setMessage('Enter a whole number of zero or more.')
      return
    }

    const saved = updateStore((current) => ({
      ...current,
      products: current.products.map((product) =>
        product.slug === slug
          ? { ...product, availableQuantity: quantity }
          : product,
      ),
    }))

    setMessage(saved ? 'Stock updated in this browser.' : 'Stock was not saved.')
  }

  return (
    <div className="farmer-page">
      <FarmerPageTitle
        description="Set the quantity shown in this farmer demo. Stock changes stay in this browser and are not sent to customers."
        title="Manage stock"
      />
      {store.products.length === 0 ? (
        <div className="farmer-empty">Add a product before managing stock.</div>
      ) : (
        <div className="farmer-list">
          {store.products.map((product) => (
            <form
              className="farmer-card farmer-list-row"
              key={product.slug}
              onSubmit={(event) => saveQuantity(event, product.slug)}
            >
              <div>
                <strong>{product.name}</strong>
                <p className="farmer-muted">Current: {product.availableQuantity} {product.unit}</p>
              </div>
              <label>
                <span>{t('newStockQuantity')} ({product.unit})</span>
                <input
                  aria-label={`${product.name} available quantity`}
                  className="farmer-stock-input"
                  defaultValue={product.availableQuantity}
                  min="0"
                  name="quantity"
                  required
                  step="1"
                  type="number"
                />
              </label>
              <span>{product.category}</span>
              <button
                className="button button--primary"
                disabled={Boolean(storageError)}
                type="submit"
              >
                {t('saveStock')}
              </button>
            </form>
          ))}
        </div>
      )}
      {message && <p className="farmer-action-message" role="status">{message}</p>}
      {storageError && <p className="farmer-error" role="alert">{storageError}</p>}
    </div>
  )
}

function LiveManageStockPage() {
  const { request } = useAuth()
  const { t } = useLanguage()
  const [products, setProducts] = useState<ApiProduct[]>([])
  const [message, setMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [savingProduct, setSavingProduct] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let active = true
    request<ApiProduct[]>('/farmer/products')
      .then((items) => {
        if (active) setProducts(items)
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(
          error instanceof ApiError ? error.message : 'Your stock could not be loaded.',
        )
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [refreshKey, request])

  async function saveQuantity(event: FormEvent<HTMLFormElement>, product: ApiProduct) {
    event.preventDefault()
    setErrorMessage('')
    setMessage('')
    const formData = new FormData(event.currentTarget)
    const quantity = Number(formData.get('quantity'))
    if (!Number.isInteger(quantity) || quantity < 0) {
      setErrorMessage('Enter a whole number of zero or more.')
      return
    }

    setSavingProduct(product.id)
    try {
      await request<ApiProduct>(`/products/${product.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ available_quantity: quantity }),
      })
      setMessage(`${product.name} stock updated in the VEYA API.`)
      setRefreshKey((value) => value + 1)
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError ? error.message : 'Stock could not be updated.',
      )
    } finally {
      setSavingProduct(null)
    }
  }

  return (
    <div className="farmer-page">
      <FarmerPageTitle
        description="Stock updates are saved to your live listing. Reserved quantities cannot be reduced below pending order commitments."
        title="Manage stock"
      />
      {isLoading ? (
        <p role="status">Loading your inventory…</p>
      ) : products.length === 0 ? (
        <div className="farmer-empty">Add an active listing before managing stock.</div>
      ) : (
        <div className="farmer-list">
          {products.map((product) => (
            <form
              className="farmer-card farmer-list-row"
              key={product.id}
              onSubmit={(event) => saveQuantity(event, product)}
            >
              <div>
                <strong>{product.name}</strong>
                <p className="farmer-muted">Current available: {product.available_quantity} {product.unit}</p>
              </div>
              <label>
                <span>{t('newStockQuantity')} ({product.unit})</span>
                <input
                  aria-label={`${product.name} available quantity`}
                  className="farmer-stock-input"
                  defaultValue={product.available_quantity}
                  min="0"
                  name="quantity"
                  required
                  step="1"
                  type="number"
                />
              </label>
              <span>{product.category.name}</span>
              <button
                className="button button--primary"
                disabled={savingProduct === product.id}
                type="submit"
              >
                {savingProduct === product.id ? 'Saving…' : t('saveStock')}
              </button>
            </form>
          ))}
        </div>
      )}
      {message && <p className="farmer-action-message" role="status">{message}</p>}
      {errorMessage && <p className="farmer-error" role="alert">{errorMessage}</p>}
    </div>
  )
}

export default ManageStockPage
