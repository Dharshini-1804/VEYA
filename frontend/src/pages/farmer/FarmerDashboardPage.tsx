import { useEffect, useState } from 'react'
import {
  ArrowRight,
  BarChart3,
  Boxes,
  ClipboardList,
  PackageOpen,
  Plus,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import FarmerPageTitle from '../../components/farmer/FarmerPageTitle'
import { useAuth } from '../../context/useAuth'
import { useFarmerStore } from '../../context/useFarmerStore'
import { useLanguage } from '../../i18n/useLanguage'
import { ApiError } from '../../services/apiClient'
import type { ApiFarmerProfile, ApiOrder, ApiProduct } from '../../services/apiTypes'
import { formatCurrency } from '../../utils/formatCurrency'
import { getOrderTotal, getRevenue } from '../../utils/farmerMetrics'

function FarmerDashboardPage() {
  const { user } = useAuth()
  return user?.role === 'farmer' ? <LiveFarmerDashboardPage /> : <DemoFarmerDashboardPage />
}

function DemoFarmerDashboardPage() {
  const { store } = useFarmerStore()
  const { t } = useLanguage()
  const needsAction = store.orders.filter((order) => order.status === 'placed')
  const activeOrders = store.orders.filter((order) =>
    ['placed', 'accepted', 'preparing', 'ready'].includes(order.status),
  )
  const lowStockCount = store.products.filter(
    (product) => product.availableQuantity <= 3,
  ).length

  return (
    <div className="farmer-page">
      <FarmerPageTitle
        action={
          <Link className="button button--primary" to="/farmer/products/new">
            <Plus aria-hidden="true" size={16} />
            {t('addProduct')}
          </Link>
        }
        description="A clear snapshot of this browser-only farmer demo. These sample listings and orders are not connected to customers."
        title={`${t('farmerDashboard')}, ${store.profile.farmName}`}
      />

      <section aria-label="Farm demo activity" className="farmer-stat-grid">
        <div className="farmer-stat-card">
          <span className="farmer-stat-card__label">Products listed</span>
          <strong>{store.products.length}</strong>
          <span className="farmer-muted">Saved in this browser</span>
        </div>
        <div className="farmer-stat-card">
          <span className="farmer-stat-card__label">Orders to review</span>
          <strong>{needsAction.length}</strong>
          <span className="farmer-muted">Anonymous sample orders</span>
        </div>
        <div className="farmer-stat-card">
          <span className="farmer-stat-card__label">Active orders</span>
          <strong>{activeOrders.length}</strong>
          <span className="farmer-muted">Not connected to delivery</span>
        </div>
        <div className="farmer-stat-card">
          <span className="farmer-stat-card__label">Demo revenue</span>
          <strong>{formatCurrency(getRevenue(store))}</strong>
          <span className="farmer-muted">Completed sample orders only</span>
        </div>
      </section>

      <section className="farmer-shortcuts" aria-label="Farmer actions">
        <Link to="/farmer/products/new">
          <Plus aria-hidden="true" size={18} />
          {t('addProduct')}
          <ArrowRight aria-hidden="true" size={16} />
        </Link>
        <Link to="/farmer/stock">
          <Boxes aria-hidden="true" size={18} />
          {t('manageStock')}
          <ArrowRight aria-hidden="true" size={16} />
        </Link>
        <Link to="/farmer/orders">
          <ClipboardList aria-hidden="true" size={18} />
          {t('manageOrders')}
          <ArrowRight aria-hidden="true" size={16} />
        </Link>
      </section>

      <div className="farmer-card-grid">
        <section className="farmer-card">
          <h2>Stock that may need attention</h2>
          {lowStockCount > 0 ? (
            <p>
              {lowStockCount} sample listing{lowStockCount === 1 ? '' : 's'} have
              3 or fewer units available. Review quantities before updating stock.
            </p>
          ) : (
            <p>All sample listings have more than 3 units available.</p>
          )}
          <Link className="text-link" to="/farmer/stock">
            Review stock <ArrowRight aria-hidden="true" size={15} />
          </Link>
        </section>
        <section className="farmer-card">
          <h2>Recent sample orders</h2>
          {store.orders.slice(0, 3).map((order) => (
            <div className="farmer-list-row" key={order.id}>
              <strong>{order.id}</strong>
              <span>{order.status}</span>
              <span>{formatCurrency(getOrderTotal(order))}</span>
              <Link
                aria-label={`Review ${order.id}`}
                className="text-link"
                to="/farmer/orders"
              >
                Review
              </Link>
            </div>
          ))}
          {store.orders.length === 0 && (
            <p className="farmer-muted">No sample orders are available.</p>
          )}
        </section>
      </div>

      <section className="farmer-shortcuts" aria-label="Farm insights">
        <Link to="/farmer/analytics">
          <BarChart3 aria-hidden="true" size={18} />
          {t('salesAnalytics')}
          <ArrowRight aria-hidden="true" size={16} />
        </Link>
        <Link to="/farmer/assistant">
          <PackageOpen aria-hidden="true" size={18} />
          {t('aiAssistant')}
          <ArrowRight aria-hidden="true" size={16} />
        </Link>
        <Link to="/farmer/fair-price">
          {t('fairPriceAssistant')}
          <ArrowRight aria-hidden="true" size={16} />
        </Link>
      </section>
    </div>
  )
}

function LiveFarmerDashboardPage() {
  const { request } = useAuth()
  const { t } = useLanguage()
  const [products, setProducts] = useState<ApiProduct[]>([])
  const [orders, setOrders] = useState<ApiOrder[]>([])
  const [profile, setProfile] = useState<ApiFarmerProfile | null>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let active = true
    Promise.all([
      request<ApiProduct[]>('/farmer/products'),
      request<ApiOrder[]>('/farmer/orders'),
      request<ApiFarmerProfile>('/farmer/profile'),
    ])
      .then(([listings, farmOrders, farmProfile]) => {
        if (!active) return
        setProducts(listings)
        setOrders(farmOrders)
        setProfile(farmProfile)
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : 'Your farmer dashboard could not be loaded.',
        )
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [request])

  const needsAction = orders.filter((order) => order.status === 'placed')
  const activeOrders = orders.filter((order) =>
    ['placed', 'accepted', 'preparing', 'ready'].includes(order.status),
  )
  const lowStockCount = products.filter(
    (product) => product.available_quantity <= 3,
  ).length
  const paidRevenue = orders
    .filter((order) => order.status === 'delivered' && order.payment_status === 'paid')
    .reduce((total, order) => total + Number(order.subtotal), 0)

  return (
    <div className="farmer-page">
      <FarmerPageTitle
        action={
          <Link className="button button--primary" to="/farmer/products/new">
            <Plus aria-hidden="true" size={16} />
            {t('addProduct')}
          </Link>
        }
        description="A snapshot of listings and order records connected to your farmer account."
        title={`${t('farmerDashboard')}${profile ? `, ${profile.farm_name}` : ''}`}
      />
      {isLoading && <p role="status">Loading your farm activity…</p>}
      {errorMessage && <p className="farmer-error" role="alert">{errorMessage}</p>}
      <section aria-label="Live farm activity" className="farmer-stat-grid">
        <div className="farmer-stat-card">
          <span className="farmer-stat-card__label">Products listed</span>
          <strong>{products.length}</strong>
          <span className="farmer-muted">VEYA API listings</span>
        </div>
        <div className="farmer-stat-card">
          <span className="farmer-stat-card__label">Orders to review</span>
          <strong>{needsAction.length}</strong>
          <span className="farmer-muted">Placed order records</span>
        </div>
        <div className="farmer-stat-card">
          <span className="farmer-stat-card__label">Active orders</span>
          <strong>{activeOrders.length}</strong>
          <span className="farmer-muted">Awaiting fulfillment</span>
        </div>
        <div className="farmer-stat-card">
          <span className="farmer-stat-card__label">Paid delivered revenue</span>
          <strong>{formatCurrency(paidRevenue)}</strong>
          <span className="farmer-muted">Confirmed paid and delivered only</span>
        </div>
      </section>
      <section className="farmer-shortcuts" aria-label="Farmer actions">
        <Link to="/farmer/products/new"><Plus aria-hidden="true" size={18} />{t('addProduct')}<ArrowRight aria-hidden="true" size={16} /></Link>
        <Link to="/farmer/stock"><Boxes aria-hidden="true" size={18} />{t('manageStock')}<ArrowRight aria-hidden="true" size={16} /></Link>
        <Link to="/farmer/orders"><ClipboardList aria-hidden="true" size={18} />{t('manageOrders')}<ArrowRight aria-hidden="true" size={16} /></Link>
      </section>
      <div className="farmer-card-grid">
        <section className="farmer-card">
          <h2>Stock that may need attention</h2>
          <p>
            {lowStockCount > 0
              ? `${lowStockCount} live listing${lowStockCount === 1 ? '' : 's'} have 3 or fewer available units.`
              : 'No live listings are currently at or below 3 available units.'}
          </p>
          <Link className="text-link" to="/farmer/stock">Review stock <ArrowRight aria-hidden="true" size={15} /></Link>
        </section>
        <section className="farmer-card">
          <h2>Recent account orders</h2>
          {orders.slice(0, 3).map((order) => (
            <div className="farmer-list-row" key={order.id}>
              <strong>{order.id}</strong>
              <span>{order.status.replaceAll('_', ' ')}</span>
              <span>{formatCurrency(Number(order.subtotal))}</span>
              <Link className="text-link" to="/farmer/orders">Review</Link>
            </div>
          ))}
          {orders.length === 0 && <p className="farmer-muted">No live orders are available.</p>}
          {orders.some((order) => order.status === 'awaiting_payment') && (
            <p className="farmer-alert">Payment is not configured; awaiting-payment orders are not actionable and no notification has been sent.</p>
          )}
        </section>
      </div>
      <section className="farmer-shortcuts" aria-label="Farm insights">
        <Link to="/farmer/analytics"><BarChart3 aria-hidden="true" size={18} />{t('salesAnalytics')}<ArrowRight aria-hidden="true" size={16} /></Link>
        <Link to="/farmer/assistant"><PackageOpen aria-hidden="true" size={18} />{t('aiAssistant')}<ArrowRight aria-hidden="true" size={16} /></Link>
      </section>
    </div>
  )
}

export default FarmerDashboardPage
