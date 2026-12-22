import { useEffect, useState } from 'react'
import {
  ArrowRight,
  Heart,
  MapPin,
  PackageOpen,
  ShoppingBasket,
  ShoppingCart,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import ProductCard from '../../components/ProductCard'
import CustomerPageTitle from '../../components/customer/CustomerPageTitle'
import { useAuth } from '../../context/useAuth'
import { useCustomerStore } from '../../context/useCustomerStore'
import { useLanguage } from '../../i18n/useLanguage'
import { demoProducts } from '../../data/demoCatalog'
import { ApiError } from '../../services/apiClient'
import type { ApiCartLine, ApiOrder, ApiProduct, ApiWishlistItem } from '../../services/apiTypes'
import { formatCurrency } from '../../utils/formatCurrency'

function CustomerDashboardPage() {
  const { user } = useAuth()
  return user?.role === 'customer'
    ? <LiveCustomerDashboardPage />
    : <DemoCustomerDashboardPage />
}

function DemoCustomerDashboardPage() {
  const { store } = useCustomerStore()
  const { t } = useLanguage()
  const cartQuantity = store.cart.reduce(
    (total, item) => total + item.quantity,
    0,
  )

  return (
    <div className="customer-page">
      <CustomerPageTitle
        description={t('customerDashboardDescription')}
        eyebrow={t('customerDemoLabel')}
        title={t('welcomeLocalMarket')}
        action={
          <Link className="button button--primary" to="/customer/products">
            {t('continueShopping')} <ArrowRight aria-hidden="true" size={16} />
          </Link>
        }
      />

      <section aria-label="Your demo activity" className="customer-stat-grid">
        <Link className="customer-stat-card" to="/customer/cart">
          <span className="customer-stat-card__icon">
            <ShoppingCart aria-hidden="true" size={20} />
          </span>
          <span className="customer-stat-card__label">{t('cart')}</span>
          <strong>{cartQuantity}</strong>
          <span className="customer-stat-card__hint">{t('itemsInBrowser')}</span>
        </Link>
        <Link className="customer-stat-card" to="/customer/wishlist">
          <span className="customer-stat-card__icon">
            <Heart aria-hidden="true" size={20} />
          </span>
          <span className="customer-stat-card__label">{t('wishlist')}</span>
          <strong>{store.wishlist.length}</strong>
          <span className="customer-stat-card__hint">{t('savedSampleProducts')}</span>
        </Link>
        <Link className="customer-stat-card" to="/customer/orders">
          <span className="customer-stat-card__icon">
            <PackageOpen aria-hidden="true" size={20} />
          </span>
          <span className="customer-stat-card__label">{t('myOrders')}</span>
          <strong>{store.orders.length}</strong>
          <span className="customer-stat-card__hint">{t('localDemoOrders')}</span>
        </Link>
      </section>

      <section className="customer-shortcuts">
        <Link to="/customer/categories">
          <ShoppingBasket aria-hidden="true" size={19} />
          <span>
            <strong>{t('browseByCategory')}</strong>
            <small>{t('findProduce')}</small>
          </span>
          <ArrowRight aria-hidden="true" size={17} />
        </Link>
        <Link to="/customer/farmers">
          <MapPin aria-hidden="true" size={19} />
          <span>
            <strong>{t('exploreSampleFarms')}</strong>
            <small>{t('searchFictionalFarms')}</small>
          </span>
          <ArrowRight aria-hidden="true" size={17} />
        </Link>
      </section>

      <section className="customer-section">
        <div className="customer-section__heading">
          <div>
            <p className="eyebrow">{t('demoListings')}</p>
            <h2>{t('basketIdeas')}</h2>
          </div>
          <Link className="text-link" to="/customer/products">
            {t('browseAll')} <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </div>
        <div className="product-grid">
          {demoProducts
            .filter((product) => product.featured)
            .map((product) => (
              <ProductCard
                key={product.slug}
                product={product}
                productBasePath="/customer/products"
              />
            ))}
        </div>
      </section>
    </div>
  )
}

function LiveCustomerDashboardPage() {
  const { request } = useAuth()
  const { t } = useLanguage()
  const [cart, setCart] = useState<ApiCartLine[]>([])
  const [wishlist, setWishlist] = useState<ApiWishlistItem[]>([])
  const [orders, setOrders] = useState<ApiOrder[]>([])
  const [products, setProducts] = useState<ApiProduct[]>([])
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let active = true
    Promise.all([
      request<ApiCartLine[]>('/cart'),
      request<ApiWishlistItem[]>('/wishlist'),
      request<ApiOrder[]>('/orders'),
      request<ApiProduct[]>('/products?limit=3'),
    ])
      .then(([cartItems, savedItems, customerOrders, listings]) => {
        if (!active) return
        setCart(cartItems)
        setWishlist(savedItems)
        setOrders(customerOrders)
        setProducts(listings)
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : 'Your account dashboard could not be loaded.',
        )
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [request])

  const cartQuantity = cart.reduce((total, item) => total + item.quantity, 0)

  return (
    <div className="customer-page">
      <CustomerPageTitle
        description="A snapshot of your authenticated VEYA account data."
        eyebrow="Live customer workspace"
        title="Welcome to your local market."
        action={
          <Link className="button button--primary" to="/customer/products">
            {t('continueShopping')} <ArrowRight aria-hidden="true" size={16} />
          </Link>
        }
      />
      {isLoading && <p role="status">Loading your account activity…</p>}
      {errorMessage && <p className="customer-action-message--error" role="alert">{errorMessage}</p>}
      <section aria-label="Live account activity" className="customer-stat-grid">
        <Link className="customer-stat-card" to="/customer/cart">
          <span className="customer-stat-card__icon"><ShoppingCart aria-hidden="true" size={20} /></span>
          <span className="customer-stat-card__label">{t('cart')}</span>
          <strong>{cartQuantity}</strong>
          <span className="customer-stat-card__hint">Items in your API cart</span>
        </Link>
        <Link className="customer-stat-card" to="/customer/wishlist">
          <span className="customer-stat-card__icon"><Heart aria-hidden="true" size={20} /></span>
          <span className="customer-stat-card__label">{t('wishlist')}</span>
          <strong>{wishlist.length}</strong>
          <span className="customer-stat-card__hint">Saved to your account</span>
        </Link>
        <Link className="customer-stat-card" to="/customer/orders">
          <span className="customer-stat-card__icon"><PackageOpen aria-hidden="true" size={20} /></span>
          <span className="customer-stat-card__label">{t('myOrders')}</span>
          <strong>{orders.length}</strong>
          <span className="customer-stat-card__hint">Order records in VEYA</span>
        </Link>
      </section>
      <section className="customer-shortcuts">
        <Link to="/customer/categories">
          <ShoppingBasket aria-hidden="true" size={19} />
          <span><strong>{t('browseByCategory')}</strong><small>Explore live product categories</small></span>
          <ArrowRight aria-hidden="true" size={17} />
        </Link>
        <Link to="/customer/farmers">
          <MapPin aria-hidden="true" size={19} />
          <span><strong>Farmer recommendations</strong><small>Ranked from current VEYA listing data</small></span>
          <ArrowRight aria-hidden="true" size={17} />
        </Link>
      </section>
      <section className="customer-section">
        <div className="customer-section__heading">
          <div><p className="eyebrow">Live catalog</p><h2>Recently listed produce</h2></div>
          <Link className="text-link" to="/customer/products">{t('browseAll')} <ArrowRight aria-hidden="true" size={16} /></Link>
        </div>
        {products.length === 0 && !isLoading ? (
          <p className="customer-live-muted">No live listings are available yet.</p>
        ) : (
          <div className="customer-live-product-grid">
            {products.map((product) => (
              <article className="customer-live-product" key={product.id}>
                <Link className="customer-live-product__media" to={`/customer/products/${product.id}`}>
                  {product.photo_url ? <img alt={product.name} loading="lazy" src={product.photo_url} /> : <span>No product photo provided</span>}
                </Link>
                <div className="customer-live-product__body">
                  <span>{product.category.name}</span>
                  <h2><Link to={`/customer/products/${product.id}`}>{product.name}</Link></h2>
                  <p>{product.location}</p>
                  <div><strong>{formatCurrency(Number(product.price))}</strong> / {product.unit}</div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default CustomerDashboardPage
