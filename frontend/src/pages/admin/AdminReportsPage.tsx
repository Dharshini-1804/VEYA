import { useEffect, useState } from 'react'
import AdminPageTitle from '../../components/admin/AdminPageTitle'
import { useAuth } from '../../context/useAuth'
import { useAdminStore } from '../../context/useAdminStore'
import { ApiError } from '../../services/apiClient'
import type { ApiAdminReport } from '../../services/apiTypes'
import { formatCurrency } from '../../utils/formatCurrency'
import { getDeliveredRevenue } from '../../utils/adminMetrics'

function AdminReportsPage() {
  const { user } = useAuth()
  return user?.role === 'admin'
    ? <LiveAdminReportsPage />
    : <DemoAdminReportsPage />
}

function DemoAdminReportsPage() {
  const { store } = useAdminStore()
  const listedProducts = store.products.filter((product) => product.status === 'listed')
  const deliveredOrders = store.orders.filter((order) => order.status === 'delivered')
  const categoryCounts = store.products.reduce<Record<string, number>>(
    (counts, product) => {
      counts[product.category] = (counts[product.category] ?? 0) + 1
      return counts
    },
    {},
  )
  const maxCategoryCount = Math.max(1, ...Object.values(categoryCounts))

  return (
    <div className="admin-page">
      <AdminPageTitle
        description="Every figure is computed from fictional records in this browser. This is not a live operational or financial report."
        title="Demo reports"
      />
      <section className="admin-stat-grid" aria-label="Admin report metrics">
        <div className="admin-stat-card">
          <span>Active demo customers</span>
          <strong>{store.customers.filter((customer) => customer.accountStatus === 'active').length}</strong>
        </div>
        <div className="admin-stat-card">
          <span>Farmers awaiting review</span>
          <strong>{store.farmers.filter((farmer) => farmer.verificationStatus === 'review').length}</strong>
        </div>
        <div className="admin-stat-card">
          <span>Visible sample listings</span>
          <strong>{listedProducts.length}</strong>
        </div>
        <div className="admin-stat-card">
          <span>Delivered sample orders</span>
          <strong>{deliveredOrders.length}</strong>
        </div>
      </section>
      <div className="admin-grid">
        <section className="admin-card">
          <h2>Listing mix by category</h2>
          <div className="admin-category-list">
            {Object.entries(categoryCounts).map(([category, count]) => (
              <div className="admin-category-row" key={category}>
                <span>{category}</span>
                <div className="admin-bar-track" role="img" aria-label={`${category}: ${count} demo listings`}>
                  <div
                    className="admin-bar-fill"
                    style={{ width: `${(count / maxCategoryCount) * 100}%` }}
                  />
                </div>
                <strong>{count}</strong>
              </div>
            ))}
          </div>
        </section>
        <section className="admin-card">
          <h2>Delivered sample order value</h2>
          <p>{formatCurrency(getDeliveredRevenue(store))}</p>
          <p>
            This total is calculated from demo orders marked delivered. It does not represent payment settlement, commission, or actual revenue.
          </p>
        </section>
      </div>
      <div className="admin-notice" role="note" style={{ marginTop: '1rem' }}>
        Report filters, exports, and production metrics will require the secured backend and database in a later stage.
      </div>
    </div>
  )
}

function LiveAdminReportsPage() {
  const { request } = useAuth()
  const [report, setReport] = useState<ApiAdminReport | null>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let active = true
    request<ApiAdminReport>('/admin/reports')
      .then((value) => {
        if (active) setReport(value)
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(
          error instanceof ApiError ? error.message : 'Admin reports could not be loaded.',
        )
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [request])

  if (isLoading) {
    return <div className="admin-page" role="status">Loading protected reports…</div>
  }
  if (!report) {
    return <div className="admin-page"><p className="farmer-error" role="alert">{errorMessage}</p></div>
  }

  const statusEntries = Object.entries(report.orders_by_status)
  const largestStatusCount = Math.max(1, ...statusEntries.map(([, count]) => count))

  return (
    <div className="admin-page">
      <AdminPageTitle
        description="Live aggregate metrics from the VEYA database. Delivered totals are not payment settlement reports."
        title="Admin reports"
      />
      <section className="admin-stat-grid" aria-label="Live admin report metrics">
        <div className="admin-stat-card"><span>Customers</span><strong>{report.active_customers} / {report.total_customers} active</strong></div>
        <div className="admin-stat-card"><span>Farmers</span><strong>{report.active_farmers} / {report.total_farmers} active</strong></div>
        <div className="admin-stat-card"><span>Products</span><strong>{report.active_products} / {report.total_products} active</strong></div>
        <div className="admin-stat-card"><span>Orders</span><strong>{report.total_orders}</strong></div>
      </section>
      <div className="admin-grid">
        <section className="admin-card">
          <h2>Orders by status</h2>
          {statusEntries.length === 0 ? (
            <p className="admin-muted">No live orders have been recorded.</p>
          ) : (
            <div className="admin-category-list">
              {statusEntries.map(([status, count]) => (
                <div className="admin-category-row" key={status}>
                  <span>{status.replaceAll('_', ' ')}</span>
                  <div className="admin-bar-track" role="img" aria-label={`${status}: ${count} orders`}>
                    <div className="admin-bar-fill" style={{ width: `${(count / largestStatusCount) * 100}%` }} />
                  </div>
                  <strong>{count}</strong>
                </div>
              ))}
            </div>
          )}
        </section>
        <section className="admin-card">
          <h2>Delivered order subtotal</h2>
          <p>{formatCurrency(Number(report.delivered_order_subtotal))}</p>
          <p>{report.delivered_orders} delivered orders recorded. This is not a payment settlement or actual revenue statement.</p>
        </section>
      </div>
      {errorMessage && <p className="farmer-error" role="alert">{errorMessage}</p>}
    </div>
  )
}

export default AdminReportsPage
