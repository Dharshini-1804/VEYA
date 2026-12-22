import { useEffect, useState } from 'react'
import { ArrowLeft, Heart, MapPin, Minus, Plus } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import DemoBadge from '../../components/DemoBadge'
import { useCustomerStore } from '../../context/useCustomerStore'
import { useAuth } from '../../context/useAuth'
import { demoProducts } from '../../data/demoCatalog'
import { useLanguage } from '../../i18n/useLanguage'
import { ApiError } from '../../services/apiClient'
import type { ApiCartLine, ApiProduct, ApiWishlistItem } from '../../services/apiTypes'
import type { DemoProduct } from '../../types/marketplace'
import { formatCurrency } from '../../utils/formatCurrency'
import { translateCategory } from '../../utils/translateCategory'

function CustomerProductDetailsPage() {
  const { user } = useAuth()
  return user?.role === 'customer'
    ? <LiveCustomerProductDetailsPage />
    : <DemoCustomerProductDetailsPage />
}

function DemoCustomerProductDetailsPage() {
  const { slug } = useParams()
  const product = demoProducts.find((item) => item.slug === slug)

  if (!product) {
    return (
      <div className="customer-page">
        <div className="customer-empty-state">
          <h1>Sample product not found</h1>
          <Link className="button button--primary" to="/customer/products">
            Explore products
          </Link>
        </div>
      </div>
    )
  }

  return <CustomerProductView product={product} />
}

function LiveCustomerProductDetailsPage() {
  const { slug } = useParams()
  const { request } = useAuth()
  const { t } = useLanguage()
  const [product, setProduct] = useState<ApiProduct | null>(null)
  const [wishlisted, setWishlisted] = useState(false)
  const [cartQuantity, setCartQuantity] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [isAddingToCart, setIsAddingToCart] = useState(false)
  const [errorMessage, setErrorMessage] = useState(
    slug ? '' : 'Product identifier is missing.',
  )
  const [actionMessage, setActionMessage] = useState('')
  const [isLoading, setIsLoading] = useState(Boolean(slug))

  useEffect(() => {
    if (!slug) return

    let active = true
    Promise.all([
      request<ApiProduct>(`/products/${encodeURIComponent(slug)}`),
      request<ApiWishlistItem[]>('/wishlist'),
      request<ApiCartLine[]>('/cart'),
    ])
      .then(([item, wishlist, cart]) => {
        if (!active) return
        setProduct(item)
        setWishlisted(wishlist.some((entry) => entry.product_id === item.id))
        setCartQuantity(
          cart.find((entry) => entry.product_id === item.id)?.quantity ?? 0,
        )
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : 'Product details could not be loaded.',
        )
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [request, slug])

  async function addToCart() {
    if (!product || isAddingToCart) return
    setErrorMessage('')
    setActionMessage('')
    setIsAddingToCart(true)
    try {
      const updatedLine = await request<ApiCartLine>(`/cart/items/${product.id}`, {
        method: 'PUT',
        body: JSON.stringify({ quantity: cartQuantity + quantity }),
      })
      setCartQuantity(updatedLine.quantity)
      setActionMessage('Added to your VEYA account cart.')
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError ? error.message : 'The cart could not be updated.',
      )
    } finally {
      setIsAddingToCart(false)
    }
  }

  async function toggleWishlist() {
    if (!product) return
    setErrorMessage('')
    setActionMessage('')
    try {
      if (wishlisted) {
        await request<void>(`/wishlist/${product.id}`, { method: 'DELETE' })
        setWishlisted(false)
        setActionMessage('Removed from your account wishlist.')
      } else {
        await request<ApiWishlistItem>(`/wishlist/${product.id}`, { method: 'PUT' })
        setWishlisted(true)
        setActionMessage('Saved to your account wishlist.')
      }
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'Your wishlist could not be updated.',
      )
    }
  }

  if (isLoading) {
    return <div className="customer-page" role="status">Loading live product…</div>
  }
  if (!product) {
    return (
      <div className="customer-page">
        <div className="customer-empty-state">
          <h1>Product not available</h1>
          <p role="alert">{errorMessage}</p>
          <Link className="button button--primary" to="/customer/products">Explore products</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="customer-page">
      <Link className="customer-back-link" to="/customer/products">
        <ArrowLeft aria-hidden="true" size={16} />
        {t('continueShopping')}
      </Link>
      <div className="customer-product-detail">
        <div className="customer-product-detail__image">
          {product.photo_url ? (
            <img alt={product.name} decoding="async" src={product.photo_url} />
          ) : (
            <div className="customer-live-product-placeholder">No product photo provided</div>
          )}
        </div>
        <div className="customer-product-detail__content">
          <p className="eyebrow">{product.category.name}</p>
          <h1>{product.name}</h1>
          <p className="customer-product-detail__price">
            <strong>{formatCurrency(Number(product.price))}</strong> / {product.unit}
          </p>
          <p className="customer-product-detail__description">{product.description}</p>
          <div className="customer-product-detail__farm">
            <MapPin aria-hidden="true" size={18} />
            <span>
              <strong>Farmer listing</strong>
              {product.location} · VEYA API record
            </span>
          </div>
          <div className="customer-product-detail__availability">
            {product.available_quantity} {product.unit} available
            <span>Current API stock</span>
          </div>
          <div className="customer-quantity-control">
            <span>{t('quantity')}</span>
            <div>
              <button
                aria-label="Decrease quantity"
                disabled={quantity <= 1}
                onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                type="button"
              >
                <Minus aria-hidden="true" size={15} />
              </button>
              <output aria-live="polite">{quantity}</output>
              <button
                aria-label="Increase quantity"
                disabled={quantity >= product.available_quantity - cartQuantity}
                onClick={() =>
                  setQuantity((value) =>
                    Math.min(product.available_quantity - cartQuantity, value + 1),
                  )
                }
                type="button"
              >
                <Plus aria-hidden="true" size={15} />
              </button>
            </div>
          </div>
          <div className="customer-product-detail__actions">
            <button
              className="button button--primary button--large"
              disabled={
                isAddingToCart ||
                !product.is_active ||
                quantity + cartQuantity > product.available_quantity ||
                product.available_quantity < 1
              }
              onClick={addToCart}
              type="button"
            >
              {t('addToCart')}
            </button>
            <button
              aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
              aria-pressed={wishlisted}
              className={`customer-wishlist-button${wishlisted ? ' customer-wishlist-button--active' : ''}`}
              onClick={toggleWishlist}
              type="button"
            >
              <Heart aria-hidden="true" fill={wishlisted ? 'currentColor' : 'none'} size={19} />
              {t('wishlist')}
            </button>
          </div>
          {actionMessage && <p className="customer-action-message" role="status">{actionMessage}</p>}
          {errorMessage && <p className="customer-action-message--error" role="alert">{errorMessage}</p>}
          <p className="customer-local-note">Cart and wishlist are saved to your authenticated VEYA account.</p>
        </div>
      </div>
    </div>
  )
}

function CustomerProductView({ product }: { product: DemoProduct }) {
  const { store, storageError, updateStore } = useCustomerStore()
  const { t } = useLanguage()
  const [quantity, setQuantity] = useState(1)
  const [actionMessage, setActionMessage] = useState('')

  const wishlisted = store.wishlist.includes(product.slug)
  const existingCartQuantity =
    store.cart.find((item) => item.productSlug === product.slug)?.quantity ?? 0

  function addToCart() {
    if (existingCartQuantity + quantity > product.availableQuantity) {
      setActionMessage(
        `This sample listing has ${product.availableQuantity} units available in demo data.`,
      )
      return
    }

    const saved = updateStore((current) => {
      const currentItem = current.cart.find(
        (item) => item.productSlug === product.slug,
      )
      const nextCart = currentItem
        ? current.cart.map((item) =>
            item.productSlug === product.slug
              ? { ...item, quantity: item.quantity + quantity }
              : item,
          )
        : [...current.cart, { productSlug: product.slug, quantity }]

      return { ...current, cart: nextCart }
    })

    if (saved) {
      setActionMessage('Added to your browser-only demo cart.')
    }
  }

  function toggleWishlist() {
    const saved = updateStore((current) => ({
      ...current,
      wishlist: wishlisted
        ? current.wishlist.filter((item) => item !== product.slug)
        : [...current.wishlist, product.slug],
    }))

    if (saved) {
      setActionMessage(
        wishlisted
          ? 'Removed from your browser-only wishlist.'
          : 'Saved to your browser-only wishlist.',
      )
    }
  }

  return (
    <div className="customer-page">
      <Link className="customer-back-link" to="/customer/products">
        <ArrowLeft aria-hidden="true" size={16} />
        {t('continueShopping')}
      </Link>
      <div className="customer-product-detail">
        <div className="customer-product-detail__image">
          <img
            alt={product.name}
            decoding="async"
            height="1000"
            src={product.imageUrl}
            width="1200"
          />
          <DemoBadge />
        </div>
        <div className="customer-product-detail__content">
          <p className="eyebrow">{translateCategory(product.category, t)}</p>
          <h1>{product.name}</h1>
          <p className="customer-product-detail__price">
            <strong>{formatCurrency(product.price)}</strong> / {product.unit}
          </p>
          <p className="customer-product-detail__description">
            {product.description}
          </p>
          <div className="customer-product-detail__farm">
            <MapPin aria-hidden="true" size={18} />
            <span>
              <strong>{product.farmName}</strong>
              {product.location} · fictional demo profile
            </span>
          </div>
          <div className="customer-product-detail__availability">
            Sample quantity: {product.availableQuantity} {product.unit}
            <span>Not live inventory</span>
          </div>
          <div className="customer-quantity-control">
            <span>{t('quantity')}</span>
            <div>
              <button
                aria-label="Decrease quantity"
                disabled={quantity <= 1}
                onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                type="button"
              >
                <Minus aria-hidden="true" size={15} />
              </button>
              <output aria-live="polite">{quantity}</output>
              <button
                aria-label="Increase quantity"
                disabled={quantity >= product.availableQuantity}
                onClick={() =>
                  setQuantity((value) =>
                    Math.min(product.availableQuantity, value + 1),
                  )
                }
                type="button"
              >
                <Plus aria-hidden="true" size={15} />
              </button>
            </div>
          </div>
          <div className="customer-product-detail__actions">
            <button
              className="button button--primary button--large"
              disabled={Boolean(storageError)}
              onClick={addToCart}
              type="button"
            >
              {t('addToCart')}
            </button>
            <button
              aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
              aria-pressed={wishlisted}
              className={`customer-wishlist-button${wishlisted ? ' customer-wishlist-button--active' : ''}`}
              disabled={Boolean(storageError)}
              onClick={toggleWishlist}
              type="button"
            >
              <Heart aria-hidden="true" fill={wishlisted ? 'currentColor' : 'none'} size={19} />
              {t('wishlist')}
            </button>
          </div>
          {actionMessage && (
            <p className="customer-action-message" role="status">
              {actionMessage}
            </p>
          )}
          {storageError && (
            <p className="customer-action-message customer-action-message--error" role="alert">
              {storageError}
            </p>
          )}
          <p className="customer-local-note">
            Demo cart and wishlist changes are saved in this browser only.
          </p>
        </div>
      </div>
    </div>
  )
}

export default CustomerProductDetailsPage
