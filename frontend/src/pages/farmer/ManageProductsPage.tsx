import { ArrowRight, Pencil, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import FarmerPageTitle from '../../components/farmer/FarmerPageTitle'
import { useAuth } from '../../context/useAuth'
import { useFarmerStore } from '../../context/useFarmerStore'
import { ApiError } from '../../services/apiClient'
import type { ApiProduct } from '../../services/apiTypes'
import { formatCurrency } from '../../utils/formatCurrency'

function ManageProductsPage() {
  const { user } = useAuth()
  return user?.role === 'farmer' ? <LiveManageProductsPage /> : <DemoManageProductsPage />
}

function DemoManageProductsPage() {
  const { store, storageError, updateStore } = useFarmerStore()
  const [message, setMessage] = useState('')

  function removeProduct(slug: string, name: string) {
    const saved = updateStore((current) => ({
      ...current,
      products: current.products.filter((product) => product.slug !== slug),
    }))

    setMessage(
      saved
        ? `${name} was removed from this browser's farmer demo.`
        : 'The listing could not be removed.',
    )
  }

  return (
    <div className="farmer-page">
      <FarmerPageTitle
        action={
          <Link className="button button--primary" to="/farmer/products/new">
            <Plus aria-hidden="true" size={16} />
            Add product
          </Link>
        }
        description="Edit or remove your sample listings. Changes are saved in this browser and do not update the public catalog."
        title="Manage products"
      />
      {store.products.length === 0 ? (
        <div className="farmer-empty">
          <p>No products yet. Add a listing to start the demo.</p>
          <Link className="button button--primary" to="/farmer/products/new">
            Add your first product
          </Link>
        </div>
      ) : (
        <div className="farmer-card-grid">
          {store.products.map((product) => (
            <article className="farmer-card" key={product.slug}>
              <img
                alt=""
                className="farmer-image-preview"
                decoding="async"
                loading="lazy"
                src={product.imageUrl}
              />
              <p className="farmer-status">Demo listing</p>
              <h2>{product.name}</h2>
              <p>
                {formatCurrency(product.price)} / {product.unit} ·{' '}
                {product.availableQuantity} {product.unit} available
              </p>
              <p>{product.category} · {product.location}</p>
              <div className="farmer-order__actions">
                <Link
                  className="button button--secondary"
                  to={`/farmer/products/${product.slug}/edit`}
                >
                  <Pencil aria-hidden="true" size={15} />
                  Edit
                </Link>
                <button
                  className="button button--secondary"
                  disabled={Boolean(storageError)}
                  onClick={() => removeProduct(product.slug, product.name)}
                  type="button"
                >
                  <Trash2 aria-hidden="true" size={15} />
                  Remove
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
      {message && <p className="farmer-action-message" role="status">{message}</p>}
      {storageError && <p className="farmer-error" role="alert">{storageError}</p>}
      <p className="farmer-muted">
        Customer listings are not synced in this stage.{' '}
        <Link className="text-link" to="/farmer/help">
          Learn about the demo <ArrowRight aria-hidden="true" size={14} />
        </Link>
      </p>
    </div>
  )
}

function LiveManageProductsPage() {
  const { request } = useAuth()
  const [products, setProducts] = useState<ApiProduct[]>([])
  const [errorMessage, setErrorMessage] = useState('')
  const [message, setMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [busyProduct, setBusyProduct] = useState<string | null>(null)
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
          error instanceof ApiError ? error.message : 'Your listings could not be loaded.',
        )
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [refreshKey, request])

  async function deactivateProduct(product: ApiProduct) {
    setErrorMessage('')
    setMessage('')
    setBusyProduct(product.id)
    try {
      await request<void>(`/products/${product.id}`, { method: 'DELETE' })
      setMessage(`${product.name} is no longer active in the public catalog.`)
      setRefreshKey((value) => value + 1)
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError ? error.message : 'The listing could not be removed.',
      )
    } finally {
      setBusyProduct(null)
    }
  }

  return (
    <div className="farmer-page">
      <FarmerPageTitle
        action={
          <Link className="button button--primary" to="/farmer/products/new">
            <Plus aria-hidden="true" size={16} />
            Add product
          </Link>
        }
        description="Manage active VEYA listings connected to your farmer account."
        title="Manage products"
      />
      {isLoading ? (
        <p role="status">Loading your listings…</p>
      ) : products.length === 0 ? (
        <div className="farmer-empty">
          <p>No live products yet. Create a listing to publish it to the API catalog.</p>
          <Link className="button button--primary" to="/farmer/products/new">Add your first product</Link>
        </div>
      ) : (
        <div className="farmer-card-grid">
          {products.map((product) => (
            <article className="farmer-card" key={product.id}>
              {product.photo_url ? (
                <img
                  alt=""
                  className="farmer-image-preview"
                  decoding="async"
                  loading="lazy"
                  src={product.photo_url}
                />
              ) : (
                <div className="farmer-image-placeholder">No product photo provided</div>
              )}
              <p className="farmer-status">Live listing · {product.is_active ? 'Active' : 'Inactive'}</p>
              <h2>{product.name}</h2>
              <p>
                {formatCurrency(Number(product.price))} / {product.unit} ·{' '}
                {product.available_quantity} {product.unit} available
              </p>
              <p>{product.category.name} · {product.location}</p>
              <div className="farmer-order__actions">
                <Link
                  className="button button--secondary"
                  to={`/farmer/products/${product.id}/edit`}
                >
                  <Pencil aria-hidden="true" size={15} />
                  Edit
                </Link>
                <button
                  className="button button--secondary"
                  disabled={busyProduct === product.id || !product.is_active}
                  onClick={() => deactivateProduct(product)}
                  type="button"
                >
                  <Trash2 aria-hidden="true" size={15} />
                  Deactivate
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
      {message && <p className="farmer-action-message" role="status">{message}</p>}
      {errorMessage && <p className="farmer-error" role="alert">{errorMessage}</p>}
    </div>
  )
}

export default ManageProductsPage
