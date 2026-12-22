import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import CustomerPageTitle from '../../components/customer/CustomerPageTitle'
import { useAuth } from '../../context/useAuth'
import { ApiError } from '../../services/apiClient'
import type { ApiProduct } from '../../services/apiTypes'
import { formatCurrency } from '../../utils/formatCurrency'
import ExploreProductsPage from '../ExploreProductsPage'

function CustomerCatalogPage() {
  const { user } = useAuth()
  if (user?.role === 'customer') return <LiveCustomerCatalogPage />
  return <ExploreProductsPage productBasePath="/customer/products" />
}

function LiveCustomerCatalogPage() {
  const { request } = useAuth()
  const [searchParams] = useSearchParams()
  const initialQuery = searchParams.get('q') ?? ''
  const initialCategory = searchParams.get('category') ?? ''
  const [products, setProducts] = useState<ApiProduct[]>([])
  const [query, setQuery] = useState(initialQuery)
  const [category, setCategory] = useState(initialCategory)
  const [maxPrice, setMaxPrice] = useState('')
  const [filters, setFilters] = useState({
    query: initialQuery,
    category: initialCategory,
    maxPrice: '',
  })
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let active = true
    const params = new URLSearchParams({ limit: '100' })
    if (filters.query) params.set('search', filters.query)
    if (filters.category) params.set('category', filters.category)
    if (filters.maxPrice) params.set('max_price', filters.maxPrice)

    request<ApiProduct[]>(`/products?${params.toString()}`)
      .then((items) => {
        if (active) setProducts(items)
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : 'Live product listings could not be loaded.',
        )
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [filters, request])

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage('')
    setIsLoading(true)
    setFilters({
      query: query.trim(),
      category,
      maxPrice: maxPrice.trim(),
    })
  }

  return (
    <div className="customer-page">
      <CustomerPageTitle
        description="Live listings from the VEYA API. Prices and stock are returned by the backend."
        title="Explore products"
      />
      <form className="customer-live-form" onSubmit={applyFilters}>
        <label>
          <span>Search products</span>
          <input
            maxLength={100}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Product name"
            value={query}
          />
        </label>
        <label>
          <span>Category</span>
          <select onChange={(event) => setCategory(event.target.value)} value={category}>
            <option value="">All categories</option>
            <option value="vegetables">Vegetables</option>
            <option value="fruits">Fruits</option>
            <option value="greens">Greens</option>
          </select>
        </label>
        <label>
          <span>Maximum price (INR)</span>
          <input
            min="0"
            onChange={(event) => setMaxPrice(event.target.value)}
            type="number"
            value={maxPrice}
          />
        </label>
        <button className="button button--primary" type="submit">Apply filters</button>
      </form>
      <div aria-live="polite" className="customer-results">
        <span>{isLoading ? 'Loading live listings…' : `${products.length} live listings`}</span>
        <span>VEYA API data</span>
      </div>
      {errorMessage && <p className="customer-action-message--error" role="alert">{errorMessage}</p>}
      {!isLoading && !errorMessage && products.length === 0 && (
        <div className="customer-empty-state" role="status">
          <h2>No live listings match your filters</h2>
          <p>Try a different search or category.</p>
        </div>
      )}
      <div className="customer-live-product-grid">
        {products.map((product) => (
          <article className="customer-live-product" key={product.id}>
            <Link
              aria-label={`View ${product.name}`}
              className="customer-live-product__media"
              to={`/customer/products/${product.id}`}
            >
              {product.photo_url ? (
                <img alt={product.name} loading="lazy" src={product.photo_url} />
              ) : (
                <span>No product photo provided</span>
              )}
            </Link>
            <div className="customer-live-product__body">
              <span>{product.category.name}</span>
              <h2><Link to={`/customer/products/${product.id}`}>{product.name}</Link></h2>
              <p>{product.location}</p>
              <div>
                <strong>{formatCurrency(Number(product.price))}</strong> / {product.unit}
                <span>{product.available_quantity} available</span>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}

export default CustomerCatalogPage
