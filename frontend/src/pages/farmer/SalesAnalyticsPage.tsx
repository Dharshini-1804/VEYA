import { useEffect, useState } from 'react'
import { ChartNoAxesColumn, IndianRupee, PackageCheck } from 'lucide-react'
import FarmerPageTitle from '../../components/farmer/FarmerPageTitle'
import { useAuth } from '../../context/useAuth'
import { useFarmerStore } from '../../context/useFarmerStore'
import { ApiError } from '../../services/apiClient'
import type { ApiOrder, ApiProduct } from '../../services/apiTypes'
import { formatCurrency } from '../../utils/formatCurrency'
import {
  getFulfilledOrders,
  getOrderTotal,
  getRevenue,
  getSoldUnitsByProduct,
} from '../../utils/farmerMetrics'

function SalesAnalyticsPage() {
  const { user } = useAuth()
  return user?.role === 'farmer' ? <LiveSalesAnalyticsPage /> : <DemoSalesAnalyticsPage />
}

function DemoSalesAnalyticsPage() {
  const { store } = useFarmerStore()
  const completedOrders = getFulfilledOrders(store)
  const unitsByProduct = getSoldUnitsByProduct(store)
  const revenueByProduct = store.products.map((product) => ({
    product,
    revenue: completedOrders.reduce((total, order) => {
      const productRevenue = order.items
        .filter((item) => item.productSlug === product.slug)
        .reduce((orderTotal, item) => orderTotal + item.quantity * item.unitPrice, 0)
      return total + productRevenue
    }, 0),
    units: unitsByProduct[product.slug] ?? 0,
  }))
  const largestRevenue = Math.max(
    1,
    ...revenueByProduct.map((entry) => entry.revenue),
  )

  return (
    <div className="farmer-page">
      <FarmerPageTitle
        description="Figures are calculated from completed sample orders saved in this browser. They are not real earnings or payment records."
        title="Sales analytics"
      />
      <section className="farmer-stat-grid" aria-label="Sample sales totals">
        <div className="farmer-stat-card">
          <IndianRupee aria-hidden="true" size={18} />
          <span className="farmer-stat-card__label">Completed demo revenue</span>
          <strong>{formatCurrency(getRevenue(store))}</strong>
        </div>
        <div className="farmer-stat-card">
          <PackageCheck aria-hidden="true" size={18} />
          <span className="farmer-stat-card__label">Completed sample orders</span>
          <strong>{completedOrders.length}</strong>
        </div>
        <div className="farmer-stat-card">
          <ChartNoAxesColumn aria-hidden="true" size={18} />
          <span className="farmer-stat-card__label">Units sold in demo orders</span>
          <strong>{Object.values(unitsByProduct).reduce((sum, units) => sum + units, 0)}</strong>
        </div>
        <div className="farmer-stat-card">
          <span className="farmer-stat-card__label">Total sample orders</span>
          <strong>{store.orders.length}</strong>
        </div>
      </section>

      <section className="farmer-card">
        <h2>Completed order revenue by product</h2>
        {revenueByProduct.length === 0 ? (
          <p className="farmer-muted">Add products to see the sample breakdown.</p>
        ) : (
          <div className="farmer-bar-list">
            {revenueByProduct.map(({ product, revenue, units }) => (
              <div className="farmer-bar-row" key={product.slug}>
                <span>{product.name}</span>
                <div
                  aria-label={`${product.name}: ${formatCurrency(revenue)}`}
                  className="farmer-bar-track"
                  role="img"
                >
                  <div
                    className="farmer-bar-fill"
                    style={{ width: `${(revenue / largestRevenue) * 100}%` }}
                  />
                </div>
                <strong>
                  {formatCurrency(revenue)}
                  <small>{units} units</small>
                </strong>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="farmer-card" style={{ marginTop: '1rem' }}>
        <h2>Completed sample orders</h2>
        {completedOrders.length === 0 ? (
          <p className="farmer-muted">Completed order totals will appear here.</p>
        ) : (
          <div className="farmer-list">
            {completedOrders.map((order) => (
              <div className="farmer-list-row" key={order.id}>
                <strong>{order.id}</strong>
                <span>{new Date(order.createdAt).toLocaleDateString()}</span>
                <span>{order.items.length} product lines</span>
                <strong>{formatCurrency(getOrderTotal(order))}</strong>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

function LiveSalesAnalyticsPage() {
  const { request } = useAuth()
  const [products, setProducts] = useState<ApiProduct[]>([])
  const [orders, setOrders] = useState<ApiOrder[]>([])
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let active = true
    Promise.all([
      request<ApiProduct[]>('/farmer/products'),
      request<ApiOrder[]>('/farmer/orders'),
    ])
      .then(([listings, farmOrders]) => {
        if (!active) return
        setProducts(listings)
        setOrders(farmOrders)
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : 'Live sales analytics could not be loaded.',
        )
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [request])

  const completedOrders = orders.filter(
    (order) => order.status === 'delivered' && order.payment_status === 'paid',
  )
  const revenueByProduct = products.map((product) => {
    const items = completedOrders.flatMap((order) => order.items)
      .filter((item) => item.product_id === product.id)
    return {
      product,
      revenue: items.reduce(
        (total, item) => total + Number(item.unit_price) * item.quantity,
        0,
      ),
      units: items.reduce((total, item) => total + item.quantity, 0),
    }
  })
  const largestRevenue = Math.max(1, ...revenueByProduct.map((entry) => entry.revenue))
  const paidRevenue = completedOrders.reduce(
    (total, order) => total + Number(order.subtotal),
    0,
  )
  const totalUnits = completedOrders
    .flatMap((order) => order.items)
    .reduce((total, item) => total + item.quantity, 0)

  return (
    <div className="farmer-page">
      <FarmerPageTitle
        description="Only confirmed paid and delivered VEYA orders count as completed sales. Pending orders are not revenue."
        title="Sales analytics"
      />
      {isLoading && <p role="status">Loading account sales data…</p>}
      {errorMessage && <p className="farmer-error" role="alert">{errorMessage}</p>}
      <section className="farmer-stat-grid" aria-label="Live sales totals">
        <div className="farmer-stat-card">
          <IndianRupee aria-hidden="true" size={18} />
          <span className="farmer-stat-card__label">Paid delivered revenue</span>
          <strong>{formatCurrency(paidRevenue)}</strong>
        </div>
        <div className="farmer-stat-card">
          <PackageCheck aria-hidden="true" size={18} />
          <span className="farmer-stat-card__label">Completed orders</span>
          <strong>{completedOrders.length}</strong>
        </div>
        <div className="farmer-stat-card">
          <ChartNoAxesColumn aria-hidden="true" size={18} />
          <span className="farmer-stat-card__label">Units delivered</span>
          <strong>{totalUnits}</strong>
        </div>
        <div className="farmer-stat-card">
          <span className="farmer-stat-card__label">Total account orders</span>
          <strong>{orders.length}</strong>
        </div>
      </section>
      <section className="farmer-card">
        <h2>Paid delivered revenue by product</h2>
        {revenueByProduct.length === 0 ? (
          <p className="farmer-muted">No account listings are available.</p>
        ) : (
          <div className="farmer-bar-list">
            {revenueByProduct.map(({ product, revenue, units }) => (
              <div className="farmer-bar-row" key={product.id}>
                <span>{product.name}</span>
                <div
                  aria-label={`${product.name}: ${formatCurrency(revenue)}`}
                  className="farmer-bar-track"
                  role="img"
                >
                  <div className="farmer-bar-fill" style={{ width: `${(revenue / largestRevenue) * 100}%` }} />
                </div>
                <strong>{formatCurrency(revenue)}<small>{units} units</small></strong>
              </div>
            ))}
          </div>
        )}
      </section>
      <section className="farmer-card" style={{ marginTop: '1rem' }}>
        <h2>Completed orders</h2>
        {completedOrders.length === 0 ? (
          <p className="farmer-muted">No paid and delivered orders have been recorded.</p>
        ) : (
          <div className="farmer-list">
            {completedOrders.map((order) => (
              <div className="farmer-list-row" key={order.id}>
                <strong>{order.id}</strong>
                <span>{new Date(order.created_at).toLocaleDateString()}</span>
                <span>{order.items.length} product lines</span>
                <strong>{formatCurrency(Number(order.subtotal))}</strong>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default SalesAnalyticsPage
