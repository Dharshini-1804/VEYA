import { useEffect, useMemo, useState } from 'react'
import AdminPageTitle from '../../components/admin/AdminPageTitle'
import { useAuth } from '../../context/useAuth'
import { useAdminStore } from '../../context/useAdminStore'
import { useLanguage } from '../../i18n/useLanguage'
import { ApiError } from '../../services/apiClient'
import type { ApiProduct } from '../../services/apiTypes'
import { formatCurrency } from '../../utils/formatCurrency'
import { translateCategory } from '../../utils/translateCategory'

function ManageProductsPage() {
  const { user } = useAuth()
  return user?.role === 'admin'
    ? <LiveAdminManageProductsPage />
    : <DemoAdminManageProductsPage />
}

function DemoAdminManageProductsPage() {
  const { store, storageError, updateStore } = useAdminStore()
  const { t } = useLanguage()
  const [query, setQuery] = useState('')
  const [message, setMessage] = useState('')
  const products = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    return store.products.filter((product) =>
      `${product.slug} ${product.name} ${product.farmName} ${product.category}`
        .toLowerCase()
        .includes(normalizedQuery),
    )
  }, [query, store.products])

  function toggleListing(slug: string) {
    const saved = updateStore((current) => ({
      ...current,
      products: current.products.map((product) =>
        product.slug === slug
          ? {
              ...product,
              status: product.status === 'listed' ? 'hidden' : 'listed',
            }
          : product,
      ),
    }))
    setMessage(saved ? 'Demo listing visibility updated locally.' : 'Change was not saved.')
  }

  return (
    <div className="admin-page">
      <AdminPageTitle
        description="Review fictional sample listings and toggle their preview visibility in this browser."
        title="Manage demo products"
      />
      <div className="admin-toolbar">
        <input
          aria-label="Search demo products"
          className="admin-search"
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search product, category, or farm"
          type="search"
          value={query}
        />
        <span className="admin-muted">{products.length} matching demo listings</span>
      </div>
      {products.length === 0 ? (
        <div className="admin-empty">No demo products match this search.</div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Demo product</th>
                <th>Farm label</th>
                <th>Category</th>
                <th>Sample price</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Local action</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.slug}>
                  <td>{product.name}</td>
                  <td>{product.farmName}</td>
                  <td>{translateCategory(product.category, t)}</td>
                  <td>{formatCurrency(product.price)} / {product.unit}</td>
                  <td>{product.quantity} {product.unit}</td>
                  <td>
                    <span
                      className={
                        product.status === 'listed'
                          ? 'admin-status'
                          : 'admin-status admin-status--muted'
                      }
                    >
                      {t(product.status === 'listed' ? 'listedStatus' : 'hiddenStatus')}
                    </span>
                  </td>
                  <td>
                    <button
                      className="button button--secondary"
                      disabled={Boolean(storageError)}
                      onClick={() => toggleListing(product.slug)}
                      type="button"
                    >
                      {t(product.status === 'listed' ? 'hideListing' : 'showListing')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="admin-notice" style={{ marginTop: '1rem' }}>
        Visibility changes affect only this admin preview. The customer and farmer demos use separate sample data.
      </p>
      {message && <p className="admin-message" role="status">{message}</p>}
      {storageError && <p className="farmer-error" role="alert">{storageError}</p>}
    </div>
  )
}

function LiveAdminManageProductsPage() {
  const { request } = useAuth()
  const [products, setProducts] = useState<ApiProduct[]>([])
  const [query, setQuery] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [busyProduct, setBusyProduct] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    request<ApiProduct[]>('/admin/products')
      .then((items) => {
        if (active) setProducts(items)
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(
          error instanceof ApiError ? error.message : 'Products could not be loaded.',
        )
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [request])

  const filteredProducts = useMemo(() => {
    const term = query.trim().toLowerCase()
    return products.filter((product) =>
      `${product.id} ${product.name} ${product.category.name} ${product.location}`
        .toLowerCase()
        .includes(term),
    )
  }, [products, query])

  async function toggleActive(product: ApiProduct) {
    setErrorMessage('')
    setBusyProduct(product.id)
    try {
      const updated = await request<ApiProduct>(`/products/${product.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !product.is_active }),
      })
      setProducts((current) =>
        current.map((item) => item.id === updated.id ? updated : item),
      )
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError ? error.message : 'Product visibility could not be changed.',
      )
    } finally {
      setBusyProduct(null)
    }
  }

  return (
    <div className="admin-page">
      <AdminPageTitle
        description="Live product listings from the protected admin API. Visibility changes affect the actual marketplace catalog."
        title="Manage products"
      />
      <div className="admin-toolbar">
        <input
          aria-label="Search products"
          className="admin-search"
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search product, category, or location"
          type="search"
          value={query}
        />
        <span className="admin-muted">{filteredProducts.length} matching listings</span>
      </div>
      {isLoading && <p role="status">Loading live products…</p>}
      {errorMessage && <p className="farmer-error" role="alert">{errorMessage}</p>}
      {!isLoading && !errorMessage && filteredProducts.length === 0 && (
        <div className="admin-empty">No product listings match this search.</div>
      )}
      {filteredProducts.length > 0 && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>Product</th><th>Farmer account</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th>Action</th></tr>
            </thead>
            <tbody>
              {filteredProducts.map((product) => (
                <tr key={product.id}>
                  <td>{product.name}</td>
                  <td>{product.farmer_id}</td>
                  <td>{product.category.name}</td>
                  <td>{formatCurrency(Number(product.price))} / {product.unit}</td>
                  <td>{product.available_quantity} {product.unit}</td>
                  <td>
                    <span className={product.is_active ? 'admin-status' : 'admin-status admin-status--muted'}>
                      {product.is_active ? 'Active' : 'Hidden'}
                    </span>
                  </td>
                  <td>
                    <button
                      className="button button--secondary"
                      disabled={busyProduct === product.id}
                      onClick={() => toggleActive(product)}
                      type="button"
                    >
                      {product.is_active ? 'Hide listing' : 'Show listing'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default ManageProductsPage
