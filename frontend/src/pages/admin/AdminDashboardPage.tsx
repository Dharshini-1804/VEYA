import { useEffect, useState } from 'react'
import { ArrowRight, BarChart3, ClipboardList, PackageOpen, Store, UsersRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import AdminPageTitle from '../../components/admin/AdminPageTitle'
import { useAuth } from '../../context/useAuth'
import { useAdminStore } from '../../context/useAdminStore'
import { ApiError } from '../../services/apiClient'
import type { ApiAdminReport, ApiOrder } from '../../services/apiTypes'
import { formatCurrency } from '../../utils/formatCurrency'
import {
  getAdminOrderStatusClass,
  getAdminOrderStatusLabel,
  getAdminOrderTotal,
  getDeliveredRevenue,
  getOpenOrderCount,
} from '../../utils/adminMetrics'

function AdminDashboardPage() {
  const { user } = useAuth()
  return user?.role === 'admin'
    ? <LiveAdminDashboardPage />
    : <DemoAdminDashboardPage />
}

function DemoAdminDashboardPage() {
  const { store } = useAdminStore()

  return (
    <div className="admin-page">
      <AdminPageTitle
        description="A snapshot of fictional preview records only. This route is not protected and is not connected to a live marketplace."
        title="Admin dashboard"
      />
      <div className="admin-notice" role="note">
        Preview data is isolated in this browser. No real customer, farmer, listing, or order is managed here.
      </div>
      <section className="admin-stat-grid" aria-label="Demo marketplace totals">
        <div className="admin-stat-card">
          <UsersRound aria-hidden="true" size={18} />
          <span>Demo customers</span>
          <strong>{store.customers.length}</strong>
        </div>
        <div className="admin-stat-card">
          <Store aria-hidden="true" size={18} />
          <span>Demo farmers</span>
          <strong>{store.farmers.length}</strong>
        </div>
        <div className="admin-stat-card">
          <PackageOpen aria-hidden="true" size={18} />
          <span>Demo listings</span>
          <strong>{store.products.length}</strong>
        </div>
        <div className="admin-stat-card">
          <ClipboardList aria-hidden="true" size={18} />
          <span>Open sample orders</span>
          <strong>{getOpenOrderCount(store)}</strong>
        </div>
      </section>
      <section className="admin-shortcuts" aria-label="Admin sections">
        <Link to="/admin/customers">
          <UsersRound aria-hidden="true" size={18} />
          {store.customers.length} demo customers
          <ArrowRight aria-hidden="true" size={16} />
        </Link>
        <Link to="/admin/farmers">
          <Store aria-hidden="true" size={18} />
          Review demo farmers
          <ArrowRight aria-hidden="true" size={16} />
        </Link>
        <Link to="/admin/reports">
          <BarChart3 aria-hidden="true" size={18} />
          Open demo reports
          <ArrowRight aria-hidden="true" size={16} />
        </Link>
      </section>
      <div className="admin-grid">
        <section className="admin-card">
          <h2>Sample order queue</h2>
          {store.orders.slice(0, 3).map((order) => (
            <div className="admin-list-row" key={order.id}>
              <strong>{order.id}</strong>
              <span>{order.customerLabel}</span>
              <span className={getAdminOrderStatusClass(order.status)}>
                {getAdminOrderStatusLabel(order.status)}
              </span>
              <strong>{formatCurrency(getAdminOrderTotal(order))}</strong>
            </div>
          ))}
          <Link className="text-link" to="/admin/orders">
            Manage sample orders <ArrowRight aria-hidden="true" size={15} />
          </Link>
        </section>
        <section className="admin-card">
          <h2>Completed sample order value</h2>
          <p>
            {formatCurrency(getDeliveredRevenue(store))} across delivered demo orders.
          </p>
          <p>This is not payment settlement or actual revenue.</p>
          <Link className="text-link" to="/admin/reports">
            View reports <ArrowRight aria-hidden="true" size={15} />
          </Link>
        </section>
      </div>
    </div>
  )
}

function LiveAdminDashboardPage() {
  const { request } = useAuth()
  const [report, setReport] = useState<ApiAdminReport | null>(null)
  const [orders, setOrders] = useState<ApiOrder[]>([])
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let active = true
    Promise.all([
      request<ApiAdminReport>('/admin/reports'),
      request<ApiOrder[]>('/admin/orders'),
    ])
      .then(([adminReport, adminOrders]) => {
        if (!active) return
        setReport(adminReport)
        setOrders(adminOrders)
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(
          error instanceof ApiError ? error.message : 'Admin dashboard data could not be loaded.',
        )
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [request])

  return (
    <div className="admin-page">
      <AdminPageTitle
        description="A snapshot of live marketplace data from protected administrator APIs."
        title="Admin dashboard"
      />
      {isLoading && <p role="status">Loading protected dashboard data…</p>}
      {errorMessage && <p className="farmer-error" role="alert">{errorMessage}</p>}
      {report && (
        <>
          <section className="admin-stat-grid" aria-label="Live marketplace totals">
            <div className="admin-stat-card"><UsersRound aria-hidden="true" size={18} /><span>Customers</span><strong>{report.total_customers}</strong></div>
            <div className="admin-stat-card"><Store aria-hidden="true" size={18} /><span>Farmers</span><strong>{report.total_farmers}</strong></div>
            <div className="admin-stat-card"><PackageOpen aria-hidden="true" size={18} /><span>Active products</span><strong>{report.active_products}</strong></div>
            <div className="admin-stat-card"><ClipboardList aria-hidden="true" size={18} /><span>Orders</span><strong>{report.total_orders}</strong></div>
          </section>
          <section className="admin-shortcuts" aria-label="Admin sections">
            <Link to="/admin/customers"><UsersRound aria-hidden="true" size={18} />Manage customers<ArrowRight aria-hidden="true" size={16} /></Link>
            <Link to="/admin/farmers"><Store aria-hidden="true" size={18} />Manage farmers<ArrowRight aria-hidden="true" size={16} /></Link>
            <Link to="/admin/reports"><BarChart3 aria-hidden="true" size={18} />Open live reports<ArrowRight aria-hidden="true" size={16} /></Link>
          </section>
          <div className="admin-grid">
            <section className="admin-card">
              <h2>Recent live orders</h2>
              {orders.slice(0, 3).map((order) => (
                <div className="admin-list-row" key={order.id}>
                  <strong>{order.id}</strong>
                  <span>{order.status.replaceAll('_', ' ')}</span>
                  <span>{order.payment_status}</span>
                  <strong>{formatCurrency(Number(order.subtotal))}</strong>
                </div>
              ))}
              {orders.length === 0 && <p className="admin-muted">No live orders have been recorded.</p>}
              <Link className="text-link" to="/admin/orders">Manage orders <ArrowRight aria-hidden="true" size={15} /></Link>
            </section>
            <section className="admin-card">
              <h2>Delivered order subtotal</h2>
              <p>{formatCurrency(Number(report.delivered_order_subtotal))}</p>
              <p>{report.delivered_orders} delivered orders. This is not a payment settlement or revenue report.</p>
            </section>
          </div>
        </>
      )}
    </div>
  )
}

export default AdminDashboardPage
