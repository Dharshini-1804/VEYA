import { useEffect, useState } from 'react'
import { ArrowRight, Heart, ShoppingCart, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import CustomerEmptyState from '../../components/customer/CustomerEmptyState'
import CustomerPageTitle from '../../components/customer/CustomerPageTitle'
import DemoBadge from '../../components/DemoBadge'
import { useAuth } from '../../context/useAuth'
import { useCustomerStore } from '../../context/useCustomerStore'
import { demoProducts } from '../../data/demoCatalog'
import { useLanguage } from '../../i18n/useLanguage'
import { ApiError } from '../../services/apiClient'
import type { ApiCartLine, ApiWishlistItem } from '../../services/apiTypes'
import { formatCurrency } from '../../utils/formatCurrency'

function WishlistPage() {
  const { user } = useAuth()
  return user?.role === 'customer' ? <LiveWishlistPage /> : <DemoWishlistPage />
}

function DemoWishlistPage() {
  const { store, storageError, updateStore } = useCustomerStore()
  const { t } = useLanguage()
  const [actionMessage, setActionMessage] = useState('')
  const savedProducts = store.wishlist.map((slug) => ({
    slug,
    product: demoProducts.find((product) => product.slug === slug) ?? null,
  }))

  function removeFromWishlist(slug: string) {
    updateStore((current) => ({
      ...current,
      wishlist: current.wishlist.filter((item) => item !== slug),
    }))
  }

  function addToCart(slug: string) {
    const product = demoProducts.find((item) => item.slug === slug)

    if (!product) {
      setActionMessage('This saved demo listing is no longer available.')
      return
    }

    const existingQuantity =
      store.cart.find((item) => item.productSlug === slug)?.quantity ?? 0

    if (existingQuantity >= product.availableQuantity) {
      setActionMessage(
        'The sample quantity limit for this demo listing has been reached.',
      )
      return
    }

    const saved = updateStore((current) => {
      const existing = current.cart.find((item) => item.productSlug === slug)

      return {
        ...current,
        cart: existing
          ? current.cart.map((item) =>
              item.productSlug === slug
                ? { ...item, quantity: item.quantity + 1 }
                : item,
            )
          : [...current.cart, { productSlug: slug, quantity: 1 }],
      }
    })

    if (saved) {
      setActionMessage('Added to your browser-only demo cart.')
    }
  }

  return (
    <div className="customer-page">
      <CustomerPageTitle
        description="Saved products are kept in this browser's demo wishlist."
        title={t('wishlist')}
      />
      {savedProducts.length === 0 ? (
        <CustomerEmptyState
          action={
            <Link className="button button--primary" to="/customer/products">
              {t('continueShopping')} <ArrowRight aria-hidden="true" size={16} />
            </Link>
          }
          description="Save a demo product and it will appear here."
          icon={<Heart aria-hidden="true" size={22} />}
          title={t('emptyWishlist')}
        />
      ) : (
        <div className="customer-wishlist-grid">
          {savedProducts.map(({ product, slug }) => (
            <article className="customer-wishlist-card" key={slug}>
              {product ? (
                <>
                  <Link
                    aria-label={`${t('viewDetails')}: ${product.name}`}
                    className="customer-wishlist-card__image"
                    to={`/customer/products/${product.slug}`}
                  >
                    <img alt={product.name} loading="lazy" src={product.imageUrl} />
                    <DemoBadge />
                  </Link>
                  <div className="customer-wishlist-card__content">
                    <h2>
                      <Link to={`/customer/products/${product.slug}`}>
                        {product.name}
                      </Link>
                    </h2>
                    <p>{formatCurrency(product.price)} / {product.unit}</p>
                    <div>
                      <button
                        className="button button--primary"
                        disabled={Boolean(storageError)}
                        onClick={() => addToCart(slug)}
                        type="button"
                      >
                        <ShoppingCart aria-hidden="true" size={16} />
                        {t('addToCart')}
                      </button>
                      <button
                        aria-label={`${t('remove')} ${product.name}`}
                        className="customer-icon-button"
                        disabled={Boolean(storageError)}
                        onClick={() => removeFromWishlist(slug)}
                        type="button"
                      >
                        <Trash2 aria-hidden="true" size={17} />
                      </button>
                    </div>
                    {actionMessage && (
                      <p className="customer-action-message" role="status">
                        {actionMessage}
                      </p>
                    )}
                  </div>
                </>
              ) : (
                <div className="customer-wishlist-card__missing">
                  <p>This saved demo product is no longer available.</p>
                  <button
                    className="button button--outline"
                    disabled={Boolean(storageError)}
                    onClick={() => removeFromWishlist(slug)}
                    type="button"
                  >
                    {t('remove')}
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
      {storageError && (
        <p className="customer-action-message customer-action-message--error" role="alert">
          {storageError}
        </p>
      )}
    </div>
  )
}

function LiveWishlistPage() {
  const { request } = useAuth()
  const { t } = useLanguage()
  const [items, setItems] = useState<ApiWishlistItem[]>([])
  const [message, setMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [busyProduct, setBusyProduct] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let active = true
    request<ApiWishlistItem[]>('/wishlist')
      .then((wishlist) => {
        if (active) setItems(wishlist)
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(
          error instanceof ApiError ? error.message : 'Your wishlist could not be loaded.',
        )
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [refreshKey, request])

  async function removeItem(productId: string) {
    setBusyProduct(productId)
    setErrorMessage('')
    setMessage('')
    try {
      await request<void>(`/wishlist/${productId}`, { method: 'DELETE' })
      setRefreshKey((value) => value + 1)
      setMessage('Removed from your account wishlist.')
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError ? error.message : 'The wishlist could not be updated.',
      )
    } finally {
      setBusyProduct(null)
    }
  }

  async function addToCart(product: ApiWishlistItem) {
    setBusyProduct(product.product_id)
    setErrorMessage('')
    setMessage('')
    try {
      const cart = await request<ApiCartLine[]>('/cart')
      const current = cart.find((line) => line.product_id === product.product_id)
      const quantity = (current?.quantity ?? 0) + 1
      if (quantity > product.available_quantity) {
        setErrorMessage('Requested quantity exceeds the current available stock.')
        return
      }
      await request<ApiCartLine>(`/cart/items/${product.product_id}`, {
        method: 'PUT',
        body: JSON.stringify({ quantity }),
      })
      setMessage(`${product.name} added to your account cart.`)
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError ? error.message : 'The cart could not be updated.',
      )
    } finally {
      setBusyProduct(null)
    }
  }

  return (
    <div className="customer-page">
      <CustomerPageTitle
        description="Saved products are stored in the VEYA API for your account."
        title={t('wishlist')}
      />
      {isLoading ? (
        <p role="status">Loading your wishlist…</p>
      ) : items.length === 0 ? (
        <CustomerEmptyState
          action={
            <Link className="button button--primary" to="/customer/products">
              {t('continueShopping')} <ArrowRight aria-hidden="true" size={16} />
            </Link>
          }
          description="Save a live product and it will appear here."
          icon={<Heart aria-hidden="true" size={22} />}
          title="Your account wishlist is empty."
        />
      ) : (
        <div className="customer-live-product-grid">
          {items.map((item) => (
            <article className="customer-live-product" key={item.product_id}>
              <Link className="customer-live-product__media" to={`/customer/products/${item.product_id}`}>
                {item.photo_url ? (
                  <img alt={item.name} loading="lazy" src={item.photo_url} />
                ) : (
                  <span>No product photo provided</span>
                )}
              </Link>
              <div className="customer-live-product__body">
                <span>{item.category.name}</span>
                <h2><Link to={`/customer/products/${item.product_id}`}>{item.name}</Link></h2>
                <p>{item.available_quantity} {item.unit} available</p>
                <div>
                  <strong>{formatCurrency(Number(item.price))}</strong> / {item.unit}
                  <button
                    className="customer-icon-button"
                    disabled={busyProduct === item.product_id}
                    onClick={() => removeItem(item.product_id)}
                    type="button"
                    aria-label={`${t('remove')} ${item.name}`}
                  >
                    <Trash2 aria-hidden="true" size={16} />
                  </button>
                </div>
                <button
                  className="button button--primary"
                  disabled={
                    busyProduct === item.product_id ||
                    !item.is_active ||
                    item.available_quantity < 1
                  }
                  onClick={() => addToCart(item)}
                  type="button"
                >
                  <ShoppingCart aria-hidden="true" size={16} />
                  {t('addToCart')}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
      {message && <p className="customer-action-message" role="status">{message}</p>}
      {errorMessage && <p className="customer-action-message--error" role="alert">{errorMessage}</p>}
    </div>
  )
}

export default WishlistPage
